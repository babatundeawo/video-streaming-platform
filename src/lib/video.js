export const CATEGORIES = ['Education', 'Music', 'Faith', 'Technology', 'Travel', 'Comedy', 'Sports', 'Lifestyle', 'Other']
export const MAX_BYTES = 100 * 1024 * 1024
export const MAX_CAPTIONS = 50000
const EXTENSIONS = ['mp4', 'mov', 'avi', 'webm']

export function validateFile(file) {
  if (!file) return 'Choose a video file.'
  const ext = file.name.split('.').pop().toLowerCase()
  if (!EXTENSIONS.includes(ext)) return 'Use an MP4, MOV, AVI or WebM file.'
  if (file.size === 0) return 'That file is empty.'
  if (file.size > MAX_BYTES) return `That file is ${formatBytes(file.size)}. The limit is 100 MB.`
  return ''
}

export function validateMeta({ title = '', description = '', category = '', captions = '' }) {
  const errors = {}
  if (title.trim().length < 3) errors.title = 'Give your video a title of at least 3 characters.'
  else if (title.length > 100) errors.title = 'Keep the title to 100 characters.'
  if (description.length > 2000) errors.description = 'Keep the description to 2,000 characters.'
  if (!CATEGORIES.includes(category)) errors.category = 'Pick a category.'
  if (captions && !captions.trimStart().startsWith('WEBVTT')) errors.captions = 'Subtitles must be a .vtt file that starts with WEBVTT.'
  else if (captions.length > MAX_CAPTIONS) errors.captions = 'That subtitle file is too large (50,000 characters at most).'
  return errors
}

export function formatBytes(n) {
  return n >= 1048576 ? `${(n / 1048576).toFixed(0)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`
}

export function formatDuration(seconds = 0) {
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

export function formatCount(n = 0) {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}

export function plural(n, word) {
  return `${formatCount(n)} ${word}${n === 1 ? '' : 's'}`
}

export function timeAgo(ms, now = Date.now()) {
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]
  const diff = Math.max(0, (now - ms) / 1000)
  for (const [unit, size] of units) {
    if (diff >= size) return new Intl.RelativeTimeFormat('en').format(-Math.floor(diff / size), unit)
  }
  return 'just now'
}

/** Views and likes, fading with age, so new videos can overtake old ones. */
export function trendingScore(v, now = Date.now()) {
  const ageDays = Math.max(0, now - v.createdAt) / 86400000
  return (v.views + v.likes * 4 + 1) / Math.pow(ageDays + 2, 1.3)
}

export const trending = (videos, now) => [...videos].sort((a, b) => trendingScore(b, now) - trendingScore(a, now))

export function search(videos, query, category = '') {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return videos.filter((v) => {
    if (category && v.category !== category) return false
    const hay = `${v.title} ${v.category} ${v.ownerName}`.toLowerCase()
    return words.every((w) => hay.includes(w))
  })
}

export function recommend(videos, current, watchedCategories = [], limit = 8) {
  const score = (v) =>
    (v.category === current.category ? 3 : 0) +
    (v.ownerId === current.ownerId ? 2 : 0) +
    (watchedCategories.includes(v.category) ? 1 : 0)
  return videos
    .filter((v) => v.id !== current.id)
    .sort((a, b) => score(b) - score(a) || trendingScore(b) - trendingScore(a))
    .slice(0, limit)
}
