import { isLive } from './config.js'

let loading
/** Loads only the backend in use, so preview mode never downloads Firebase. */
export function loadBackend() {
  loading ??= (isLive ? import('./cloud.js') : import('./local.js')).then((m) => m.default)
  return loading
}
