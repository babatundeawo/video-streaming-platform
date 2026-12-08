import { readFileSync } from 'node:fs'
import { after, before, beforeEach, test } from 'node:test'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, increment, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'

let env
const as = (uid, verified = true) => env.authenticatedContext(uid, { email_verified: verified }).firestore()
const anon = () => env.unauthenticatedContext().firestore()

const video = (ownerId, ownerName) => ({
  title: 'A test clip', description: '', category: 'Education', captions: '', allowDownload: false,
  ownerId, ownerName, url: 'https://res.cloudinary.com/demo/video/upload/v1/clip.mp4',
  duration: 10, bytes: 1000, views: 0, likes: 0, createdAt: serverTimestamp(),
})

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-afterglow', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
after(() => env.cleanup())
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'profiles/ada'), { name: 'Ada', bio: '', subscribers: 0 })
    await setDoc(doc(db, 'profiles/bola'), { name: 'Bola', bio: '', subscribers: 0 })
    await setDoc(doc(db, 'videos/v1'), { ...video('ada', 'Ada'), createdAt: new Date() })
    await setDoc(doc(db, 'admins/boss'), {})
  })
})

const marked = (db, uid, kind, delta = 1, marker = true) => {
  const batch = writeBatch(db)
  const ref = doc(db, `videos/v1/${kind}/${uid}`)
  if (marker) {
    if (delta > 0) batch.set(ref, { createdAt: serverTimestamp() })
    else batch.delete(ref)
  }
  batch.update(doc(db, 'videos/v1'), { [kind]: increment(delta) })
  return batch.commit()
}

test('anyone can watch, unknown paths are closed', async () => {
  await assertSucceeds(getDoc(doc(anon(), 'videos/v1')))
  await assertFails(setDoc(doc(as('bola'), 'anything/x'), { a: 1 }))
})

test('only verified people publish, only as themselves', async () => {
  await assertSucceeds(setDoc(doc(as('bola'), 'videos/ok'), video('bola', 'Bola')))
  await assertFails(setDoc(doc(as('bola', false), 'videos/unverified'), video('bola', 'Bola')))
  await assertFails(setDoc(doc(as('bola'), 'videos/forged'), video('ada', 'Ada')))
  await assertFails(setDoc(doc(as('bola'), 'videos/impostor'), video('bola', 'Ada')))
  await assertFails(setDoc(doc(as('bola'), 'videos/badurl'), { ...video('bola', 'Bola'), url: 'https://evil.example/x.mp4' }))
  await assertFails(setDoc(doc(as('bola'), 'videos/padded'), { ...video('bola', 'Bola'), views: 99 }))
})

test('owners edit text, nobody else, and counters cannot be forged', async () => {
  await assertSucceeds(updateDoc(doc(as('ada'), 'videos/v1'), { title: 'New title' }))
  await assertFails(updateDoc(doc(as('bola'), 'videos/v1'), { title: 'Hijacked' }))
  await assertFails(updateDoc(doc(as('ada'), 'videos/v1'), { views: 500 }))
  await assertFails(marked(as('bola'), 'bola', 'likes', 1, false))
})

test('one like and one view per person', async () => {
  const db = as('bola')
  await assertSucceeds(marked(db, 'bola', 'likes'))
  await assertFails(marked(db, 'bola', 'likes'))
  await assertSucceeds(marked(db, 'bola', 'likes', -1))
  await assertSucceeds(marked(db, 'bola', 'views'))
  await assertFails(marked(db, 'bola', 'views'))
  await assertFails(setDoc(doc(as('ada'), 'videos/v1/likes/ada'), { createdAt: serverTimestamp() }))
})

test('subscribing moves the count exactly once', async () => {
  const db = as('bola')
  const batch = writeBatch(db)
  batch.set(doc(db, 'users/bola/subscriptions/ada'), { createdAt: serverTimestamp() })
  batch.update(doc(db, 'profiles/ada'), { subscribers: increment(1) })
  await assertSucceeds(batch.commit())
  await assertFails(updateDoc(doc(db, 'profiles/ada'), { subscribers: increment(1) }))
  await assertFails(getDocs(collection(as('ada'), 'users/bola/subscriptions')))
})

test('comments belong to their author; creators and admins can remove them', async () => {
  const comment = { authorId: 'bola', authorName: 'Bola', text: 'Great', createdAt: serverTimestamp(), editedAt: null }
  await assertSucceeds(setDoc(doc(as('bola'), 'videos/v1/comments/c1'), comment))
  await assertFails(setDoc(doc(as('bola'), 'videos/v1/comments/c2'), { ...comment, authorName: 'Ada' }))
  await assertFails(updateDoc(doc(as('ada'), 'videos/v1/comments/c1'), { text: 'Edited', editedAt: serverTimestamp() }))
  await assertSucceeds(updateDoc(doc(as('bola'), 'videos/v1/comments/c1'), { text: 'Edited', editedAt: serverTimestamp() }))
  await assertSucceeds(deleteDoc(doc(as('ada'), 'videos/v1/comments/c1')))
})

test('reports are private to admins; admins can remove videos', async () => {
  const report = { videoId: 'v1', reporterId: 'bola', reason: 'Not suitable', createdAt: serverTimestamp() }
  await assertSucceeds(setDoc(doc(as('bola'), 'reports/v1_bola'), report))
  await assertFails(getDocs(collection(as('bola'), 'reports')))
  await assertSucceeds(getDocs(collection(as('boss'), 'reports')))
  await assertFails(setDoc(doc(as('bola'), 'admins/bola'), {}))
  await assertFails(deleteDoc(doc(as('bola'), 'videos/v1')))
  await assertSucceeds(deleteDoc(doc(as('boss'), 'videos/v1')))
})
