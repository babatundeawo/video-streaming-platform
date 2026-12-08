import assert from 'node:assert/strict'
import { test } from 'node:test'
import { downloadFrom, posterFrom, streamUrl } from '../../src/lib/cloudinary.js'
import { formatDuration, recommend, search, trending, validateFile, validateMeta } from '../../src/lib/video.js'

const url = 'https://res.cloudinary.com/demo/video/upload/v1/clips/a.mov'
const now = Date.now()
const v = (id, extra) => ({ id, title: id, category: 'Music', ownerName: 'Ada', ownerId: 'ada', views: 0, likes: 0, createdAt: now, ...extra })

test('file checks', () => {
  assert.equal(validateFile({ name: 'a.MP4', size: 10 }), '')
  assert.match(validateFile({ name: 'a.exe', size: 10 }), /MP4/)
  assert.match(validateFile({ name: 'a.mp4', size: 200 * 1048576 }), /100 MB/)
})

test('details checks', () => {
  assert.deepEqual(validateMeta({ title: 'Hello', category: 'Music' }), {})
  assert.ok(validateMeta({ title: 'a', category: 'Nope', captions: 'x' }).captions)
})

test('cloudinary addresses', () => {
  assert.equal(streamUrl(url, '360'), 'https://res.cloudinary.com/demo/video/upload/c_limit,h_360,q_auto/v1/clips/a.mp4')
  assert.match(posterFrom(url, 1), /so_0,.*a\.jpg$/)
  assert.match(downloadFrom(url), /fl_attachment\/v1\/clips\/a\.mov$/)
})

test('ranking and search', () => {
  const list = [v('old', { views: 50, createdAt: now - 90 * 86400000 }), v('new', { views: 5 })]
  assert.equal(trending(list, now)[0].id, 'new')
  assert.equal(search(list, 'ada new').length, 1)
  assert.equal(recommend([...list, v('me')], v('me')).some((x) => x.id === 'me'), false)
  assert.equal(formatDuration(3725), '1:02:05')
})
