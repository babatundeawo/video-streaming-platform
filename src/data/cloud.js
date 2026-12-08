// Live backend: Firebase Authentication + Firestore for accounts and data, Cloudinary for video files.
import { initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, getAuth, onAuthStateChanged, sendEmailVerification,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile,
} from 'firebase/auth'
import {
  collection, deleteDoc, doc, getDoc, getDocs, getFirestore, increment, limit, orderBy, query,
  serverTimestamp, setDoc, startAfter, updateDoc, where, writeBatch,
} from 'firebase/firestore'
import { cloudinaryConfig, firebaseConfig } from './config.js'
import { downloadFrom, posterFrom, streamUrl } from '../lib/cloudinary.js'

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)

const listeners = new Set()
let user = null

const shape = (u) => u && { uid: u.uid, name: u.displayName || 'Viewer', email: u.email, verified: u.emailVerified, bio: '' }
const emit = () => listeners.forEach((fn) => fn(user))

async function ensureProfile(u) {
  const ref = doc(db, 'profiles', u.uid)
  const snap = await getDoc(ref)
  if (snap.exists()) return snap.data()
  const profile = { name: (u.displayName || 'Viewer').slice(0, 40), bio: '', subscribers: 0, createdAt: serverTimestamp() }
  await setDoc(ref, profile)
  return profile
}

let ready = false
onAuthStateChanged(auth, async (u) => {
  user = shape(u)
  if (u) {
    // A failed profile read (offline, quota) must not block signing in.
    const profile = await ensureProfile(u).catch(() => null)
    if (profile) user = { ...user, name: profile.name, bio: profile.bio }
  }
  ready = true
  emit()
})

const need = () => {
  if (!user) throw new Error('Sign in first.')
  return user
}
const toVideo = (snap) => {
  const d = snap.data()
  return { id: snap.id, ...d, createdAt: d.createdAt?.toMillis?.() ?? Date.now(), poster: posterFrom(d.url, d.duration) }
}
const toTime = (t) => t?.toMillis?.() ?? Date.now()

function upload(file, onProgress, signal) {
  return new Promise((resolve, reject) => {
    const form = new FormData()
    form.append('file', file)
    form.append('upload_preset', cloudinaryConfig.uploadPreset)
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudinaryConfig.cloudName)}/video/upload`)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress((e.loaded / e.total) * 0.95)
    xhr.onload = () => {
      let body = {}
      try {
        body = JSON.parse(xhr.responseText)
      } catch {
        /* handled below */
      }
      if (xhr.status === 200) resolve(body)
      else reject(new Error(body.error?.message ? `Upload refused: ${body.error.message}` : 'The upload failed. Try again.'))
    }
    xhr.onerror = () => reject(new Error('The connection dropped during the upload.'))
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'))
    signal?.addEventListener('abort', () => xhr.abort())
    xhr.send(form)
  })
}

/** A like or view is one document per person; the counter moves in the same batch and the rules check both. */
async function toggle(markerRef, counterRef, field, on) {
  const exists = (await getDoc(markerRef)).exists()
  if (exists === on) return false
  const batch = writeBatch(db)
  if (on) batch.set(markerRef, { createdAt: serverTimestamp() })
  else batch.delete(markerRef)
  batch.update(counterRef, { [field]: increment(on ? 1 : -1) })
  await batch.commit()
  return true
}

export default {
  live: true,
  qualities: true,

  onAuth(fn) {
    listeners.add(fn)
    if (ready) fn(user)
    return () => listeners.delete(fn)
  },
  async signUp({ name, email, password }) {
    const { user: u } = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(u, { displayName: name.trim() })
    await sendEmailVerification(u)
    const ref = doc(db, 'profiles', u.uid)
    // The auth listener may have created a placeholder profile before the name was set.
    if ((await getDoc(ref)).exists()) await updateDoc(ref, { name: name.trim() })
    else await ensureProfile(u)
    user = { ...shape(u), name: name.trim() }
    emit()
  },
  async signIn({ email, password }) {
    await signInWithEmailAndPassword(auth, email, password)
  },
  async signInGoogle() {
    await signInWithPopup(auth, new GoogleAuthProvider())
  },
  async signOut() {
    await signOut(auth)
  },
  async resetPassword(email) {
    await sendPasswordResetEmail(auth, email)
  },
  async resendVerification() {
    await sendEmailVerification(auth.currentUser)
  },
  async refreshUser() {
    await auth.currentUser.reload()
    await auth.currentUser.getIdToken(true)
    user = { ...user, verified: auth.currentUser.emailVerified }
    emit()
  },
  async updateProfile({ name, bio }) {
    const me = need()
    await updateDoc(doc(db, 'profiles', me.uid), { name: name.trim(), bio: bio.trim() })
    await updateProfile(auth.currentUser, { displayName: name.trim() })
    user = { ...me, name: name.trim(), bio: bio.trim() }
    emit()
  },

  async listVideos({ ownerId, category, cursor, pageSize = 24 } = {}) {
    const ref = collection(db, 'videos')
    // Filtered lists sort in the browser so no extra database indexes are needed.
    if (ownerId || category) {
      const filter = ownerId ? where('ownerId', '==', ownerId) : where('category', '==', category)
      const snap = await getDocs(query(ref, filter, limit(100)))
      return { items: snap.docs.map(toVideo).sort((a, b) => b.createdAt - a.createdAt), cursor: null }
    }
    const parts = [orderBy('createdAt', 'desc'), ...(cursor ? [startAfter(cursor)] : []), limit(pageSize)]
    const snap = await getDocs(query(ref, ...parts))
    return { items: snap.docs.map(toVideo), cursor: snap.size === pageSize ? snap.docs.at(-1) : null }
  },
  async getVideo(id) {
    const snap = await getDoc(doc(db, 'videos', id))
    return snap.exists() ? toVideo(snap) : null
  },
  async source(video, quality) {
    return quality === 'original' ? video.url : streamUrl(video.url, quality)
  },
  async downloadUrl(video) {
    return downloadFrom(video.url)
  },
  async publishVideo({ file, meta, onProgress, signal }) {
    const me = need()
    if (!me.verified) throw new Error('Verify your email address before uploading.')
    const res = await upload(file, onProgress, signal)
    const ref = doc(collection(db, 'videos'))
    await setDoc(ref, {
      ...meta,
      ownerId: me.uid,
      ownerName: me.name,
      url: res.secure_url,
      duration: res.duration ?? 0,
      bytes: res.bytes ?? file.size,
      views: 0,
      likes: 0,
      createdAt: serverTimestamp(),
    })
    onProgress(1)
    return ref.id
  },
  async updateVideo(id, patch) {
    await updateDoc(doc(db, 'videos', id), patch)
  },
  async deleteVideo(id) {
    await deleteDoc(doc(db, 'videos', id))
  },
  async recordView(id) {
    const me = need()
    return toggle(doc(db, 'videos', id, 'views', me.uid), doc(db, 'videos', id), 'views', true)
  },
  async isLiked(id) {
    return user ? (await getDoc(doc(db, 'videos', id, 'likes', user.uid))).exists() : false
  },
  async setLiked(id, on) {
    const me = need()
    await toggle(doc(db, 'videos', id, 'likes', me.uid), doc(db, 'videos', id), 'likes', on)
  },

  async listComments(videoId) {
    const snap = await getDocs(query(collection(db, 'videos', videoId, 'comments'), orderBy('createdAt', 'desc'), limit(100)))
    return snap.docs.map((d) => {
      const c = d.data()
      return { id: d.id, ...c, createdAt: toTime(c.createdAt), editedAt: c.editedAt ? toTime(c.editedAt) : null }
    })
  },
  async addComment(videoId, text) {
    const me = need()
    await setDoc(doc(collection(db, 'videos', videoId, 'comments')), {
      authorId: me.uid, authorName: me.name, text, createdAt: serverTimestamp(), editedAt: null,
    })
  },
  async editComment(videoId, id, text) {
    await updateDoc(doc(db, 'videos', videoId, 'comments', id), { text, editedAt: serverTimestamp() })
  },
  async deleteComment(videoId, id) {
    await deleteDoc(doc(db, 'videos', videoId, 'comments', id))
  },

  async getChannel(id) {
    const snap = await getDoc(doc(db, 'profiles', id))
    return snap.exists() ? { uid: id, ...snap.data() } : null
  },
  async listSubscriptions() {
    if (!user) return []
    const snap = await getDocs(query(collection(db, 'users', user.uid, 'subscriptions'), limit(200)))
    return snap.docs.map((d) => d.id)
  },
  async setSubscribed(id, on) {
    const me = need()
    await toggle(doc(db, 'users', me.uid, 'subscriptions', id), doc(db, 'profiles', id), 'subscribers', on)
  },

  async getLibrary() {
    if (!user) return { watchLater: [], playlists: [] }
    const snap = await getDoc(doc(db, 'users', user.uid, 'private', 'library'))
    return snap.exists() ? snap.data() : { watchLater: [], playlists: [] }
  },
  async saveLibrary(library) {
    const me = need()
    await setDoc(doc(db, 'users', me.uid, 'private', 'library'), library)
  },

  async isAdmin() {
    if (!user) return false
    return getDoc(doc(db, 'admins', user.uid)).then((s) => s.exists(), () => false)
  },
  async reportVideo(videoId, reason) {
    const me = need()
    await setDoc(doc(db, 'reports', `${videoId}_${me.uid}`), { videoId, reporterId: me.uid, reason, createdAt: serverTimestamp() })
  },
  async listReports() {
    const snap = await getDocs(query(collection(db, 'reports'), limit(50)))
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  },
  async dismissReport(id) {
    await deleteDoc(doc(db, 'reports', id))
  },
}
