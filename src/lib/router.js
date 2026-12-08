import { useSyncExternalStore } from 'react'

// Hash routing: refresh and deep links work on GitHub Pages with no server rules.
const subscribe = (fn) => {
  window.addEventListener('hashchange', fn)
  return () => window.removeEventListener('hashchange', fn)
}
const snapshot = () => window.location.hash.slice(1) || '/'

export function useRoute() {
  const raw = useSyncExternalStore(subscribe, snapshot)
  const [path, query = ''] = raw.split('?')
  return { path, parts: path.split('/').filter(Boolean), query: new URLSearchParams(query) }
}

export const go = (to) => {
  window.location.hash = to
}
