// Pure helpers that turn a stored Cloudinary address into playback, poster and download addresses.
const withTransform = (url, transform, ext) => {
  const out = url.replace('/video/upload/', `/video/upload/${transform}/`)
  return ext ? out.replace(/\.[a-z0-9]+$/i, `.${ext}`) : out
}

export const QUALITIES = [
  { id: 'auto', label: 'Auto' },
  { id: '720', label: '720p' },
  { id: '360', label: '360p (data saver)' },
]

export function streamUrl(url, quality = 'auto') {
  const size = quality === 'auto' ? '' : `c_limit,h_${quality},`
  return withTransform(url, `${size}q_auto`, 'mp4')
}

export function posterFrom(url, duration = 0, width = 640) {
  const at = duration > 2 ? 1 : 0
  return withTransform(url, `so_${at},c_fill,w_${width},h_${Math.round((width * 9) / 16)},q_auto`, 'jpg')
}

export const downloadFrom = (url) => withTransform(url, 'fl_attachment')
