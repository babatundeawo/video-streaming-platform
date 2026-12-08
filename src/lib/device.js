// Things remembered only on this device: theme, watch history, resume points.
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(`afterglow:${key}`)) ?? fallback
  } catch {
    return fallback
  }
}
const write = (key, value) => {
  try {
    localStorage.setItem(`afterglow:${key}`, JSON.stringify(value))
  } catch {
    /* storage full or blocked: the app still works */
  }
}

export const prefs = { get: read, set: write }

export const getHistory = () => read('history', [])
export const clearHistory = () => write('history', [])

export function saveProgress(video, position, duration) {
  const entry = {
    id: video.id,
    title: video.title,
    category: video.category,
    position: duration && position > duration - 5 ? 0 : position,
    progress: duration ? Math.min(1, position / duration) : 0,
    at: Date.now(),
  }
  write('history', [entry, ...getHistory().filter((h) => h.id !== video.id)].slice(0, 50))
}
