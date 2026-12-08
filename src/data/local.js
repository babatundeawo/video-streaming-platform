// Preview backend: everything stays in this browser (IndexedDB). Nothing is uploaded anywhere.
const DB = 'afterglow-preview'
let dbPromise
const open = () =>
  (dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('kv')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))

async function run(mode, fn) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', mode)
    const req = fn(tx.objectStore('kv'))
    tx.oncomplete = () => resolve(req.result)
    tx.onerror = () => reject(tx.error)
  })
}
const get = async (key, fallback) => (await run('readonly', (s) => s.get(key))) ?? fallback
const put = (key, value) => run('readwrite', (s) => s.put(value, key))
const del = (key) => run('readwrite', (s) => s.delete(key))
const uid = () => crypto.randomUUID()

const listeners = new Set()
let user = null
const ready = get('user', null).then((u) => (user = u))
const emit = () => listeners.forEach((fn) => fn(user))
const need = () => {
  if (!user) throw new Error('Sign in first.')
  return user
}

const urls = new Map()
const blobUrl = async (key) => {
  if (!urls.has(key)) {
    const blob = await get(key)
    if (blob) urls.set(key, URL.createObjectURL(blob))
  }
  return urls.get(key) ?? ''
}

const videos = () => get('videos', [])
const hydrate = async (v) => v && { ...v, poster: await blobUrl(`poster:${v.id}`) }
const patchVideo = async (id, fn) => put('videos', (await videos()).map((v) => (v.id === id ? fn(v) : v)))

/** Reads duration and grabs a still frame, which also proves the browser can play the file. */
export function inspect(file) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('video')
    const src = URL.createObjectURL(file)
    const fail = () => {
      URL.revokeObjectURL(src)
      reject(new Error('This browser cannot play that file. In preview mode, try an MP4 or WebM.'))
    }
    el.muted = true
    el.preload = 'auto'
    el.playsInline = true
    el.onerror = fail
    el.onloadeddata = () => {
      el.currentTime = Math.min(1, (el.duration || 2) / 2)
    }
    el.onseeked = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = 360
      const ctx = canvas.getContext('2d')
      const scale = Math.max(640 / el.videoWidth, 360 / el.videoHeight)
      const w = el.videoWidth * scale
      const h = el.videoHeight * scale
      ctx.drawImage(el, (640 - w) / 2, (360 - h) / 2, w, h)
      canvas.toBlob(
        (poster) => {
          URL.revokeObjectURL(src)
          resolve({ duration: Number.isFinite(el.duration) ? el.duration : 0, poster })
        },
        'image/jpeg',
        0.82,
      )
    }
    el.src = src
  })
}

export default {
  live: false,
  qualities: false,

  onAuth(fn) {
    listeners.add(fn)
    ready.then(() => fn(user))
    return () => listeners.delete(fn)
  },
  async signUp({ name }) {
    user = { uid: user?.uid ?? uid(), name: name.trim(), bio: '', email: '', verified: true }
    await put('user', user)
    emit()
  },
  async signOut() {
    user = null
    await del('user')
    emit()
  },
  async updateProfile({ name, bio }) {
    user = { ...need(), name: name.trim(), bio: bio.trim() }
    await put('user', user)
    await put('videos', (await videos()).map((v) => (v.ownerId === user.uid ? { ...v, ownerName: user.name } : v)))
    emit()
  },

  async listVideos({ ownerId, category } = {}) {
    const all = (await videos())
      .filter((v) => (!ownerId || v.ownerId === ownerId) && (!category || v.category === category))
      .sort((a, b) => b.createdAt - a.createdAt)
    return { items: await Promise.all(all.map(hydrate)), cursor: null }
  },
  async getVideo(id) {
    return hydrate((await videos()).find((v) => v.id === id) ?? null)
  },
  async source(video) {
    return blobUrl(`file:${video.id}`)
  },
  async downloadUrl(video) {
    return blobUrl(`file:${video.id}`)
  },
  async publishVideo({ file, meta, onProgress }) {
    const me = need()
    onProgress(0.2)
    const { duration, poster } = await inspect(file)
    const id = uid()
    await put(`file:${id}`, file)
    await put(`poster:${id}`, poster)
    onProgress(0.9)
    const video = { id, ownerId: me.uid, ownerName: me.name, ...meta, duration, bytes: file.size, views: 0, likes: 0, createdAt: Date.now() }
    await put('videos', [video, ...(await videos())])
    onProgress(1)
    return id
  },
  async updateVideo(id, patch) {
    await patchVideo(id, (v) => ({ ...v, ...patch }))
  },
  async deleteVideo(id) {
    await put('videos', (await videos()).filter((v) => v.id !== id))
    await Promise.all([del(`file:${id}`), del(`poster:${id}`), del(`comments:${id}`)])
  },
  async recordView(id) {
    const me = need()
    const seen = await get('views', {})
    if (seen[`${id}:${me.uid}`]) return false
    await put('views', { ...seen, [`${id}:${me.uid}`]: true })
    await patchVideo(id, (v) => ({ ...v, views: v.views + 1 }))
    return true
  },
  async isLiked(id) {
    return Boolean(user && (await get('likes', {}))[`${id}:${user.uid}`])
  },
  async setLiked(id, on) {
    const me = need()
    const likes = await get('likes', {})
    const key = `${id}:${me.uid}`
    if (Boolean(likes[key]) === on) return
    await put('likes', { ...likes, [key]: on })
    await patchVideo(id, (v) => ({ ...v, likes: v.likes + (on ? 1 : -1) }))
  },

  async listComments(videoId) {
    return get(`comments:${videoId}`, [])
  },
  async addComment(videoId, text) {
    const me = need()
    const comment = { id: uid(), authorId: me.uid, authorName: me.name, text, createdAt: Date.now(), editedAt: null }
    await put(`comments:${videoId}`, [comment, ...(await this.listComments(videoId))])
  },
  async editComment(videoId, id, text) {
    const list = await this.listComments(videoId)
    await put(`comments:${videoId}`, list.map((c) => (c.id === id ? { ...c, text, editedAt: Date.now() } : c)))
  },
  async deleteComment(videoId, id) {
    await put(`comments:${videoId}`, (await this.listComments(videoId)).filter((c) => c.id !== id))
  },

  async getChannel(id) {
    const subs = await get('subs', [])
    const mine = user?.uid === id ? user : null
    const name = mine?.name ?? (await videos()).find((v) => v.ownerId === id)?.ownerName
    return name ? { uid: id, name, bio: mine?.bio ?? '', subscribers: subs.includes(id) ? 1 : 0 } : null
  },
  async listSubscriptions() {
    return user ? get('subs', []) : []
  },
  async setSubscribed(id, on) {
    need()
    const subs = (await get('subs', [])).filter((s) => s !== id)
    await put('subs', on ? [...subs, id] : subs)
  },

  async getLibrary() {
    return get('library', { watchLater: [], playlists: [] })
  },
  async saveLibrary(library) {
    need()
    await put('library', library)
  },

  async isAdmin() {
    return false
  },
  async reportVideo() {},
  async listReports() {
    return []
  },
  async dismissReport() {},
}
