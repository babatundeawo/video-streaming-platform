import { useEffect, useRef, useState } from 'react'
import { useApp } from '../app-context.js'
import { QUALITIES } from '../lib/cloudinary.js'
import { getHistory, prefs, saveProgress } from '../lib/device.js'

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]
const saveData = () => navigator.connection?.saveData === true

/** Video player with the Afterglow: the picture's own colours spill softly around the frame. */
export default function Player({ video, onWatched }) {
  const { api } = useApp()
  const ref = useRef(null)
  const canvas = useRef(null)
  const resume = useRef(getHistory().find((h) => h.id === video.id)?.position ?? 0)
  const watched = useRef(false)
  const [src, setSrc] = useState('')
  const [captions, setCaptions] = useState('')
  const [quality, setQuality] = useState(saveData() ? '360' : 'auto')
  const [speed, setSpeed] = useState(() => prefs.get('speed', 1))
  const [glow, setGlow] = useState(() => prefs.get('glow', !saveData() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches))
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    let live = true
    api.source(video, quality).then((url) => live && setSrc(url))
    return () => {
      live = false
    }
  }, [api, video, quality])

  useEffect(() => {
    if (!video.captions) return undefined
    const url = URL.createObjectURL(new Blob([video.captions], { type: 'text/vtt' }))
    setCaptions(url)
    return () => URL.revokeObjectURL(url)
  }, [video.captions])

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = speed
  }, [speed, src])

  // Paint a tiny copy of the current frame; CSS blurs it into light.
  useEffect(() => {
    if (!glow) return undefined
    const ctx = canvas.current.getContext('2d')
    const paint = () => {
      const el = ref.current
      if (el && el.readyState >= 2 && !document.hidden) ctx.drawImage(el, 0, 0, 32, 18)
    }
    const timer = setInterval(paint, 250)
    return () => clearInterval(timer)
  }, [glow])

  useEffect(() => {
    const keys = (e) => {
      const el = ref.current
      if (!el || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target.tagName) || document.querySelector('dialog[open]')) return
      const actions = {
        k: () => (el.paused ? el.play() : el.pause()),
        j: () => (el.currentTime -= 10),
        l: () => (el.currentTime += 10),
        m: () => (el.muted = !el.muted),
        f: () => (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.()),
      }
      actions[e.key.toLowerCase()]?.()
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])

  const save = () => {
    const el = ref.current
    if (el && el.currentTime > 1) saveProgress(video, el.currentTime, el.duration)
  }
  const lastSave = useRef(0)
  const played = useRef({ last: 0, total: 0 })

  const onTime = () => {
    const el = ref.current
    // A view counts after real playback (30 seconds, or half of a short video). Skipping ahead does not count.
    const step = el.currentTime - played.current.last
    if (step > 0 && step < 1.5) played.current.total += step
    played.current.last = el.currentTime
    if (!watched.current && played.current.total >= Math.min(30, (el.duration || 60) / 2)) {
      watched.current = true
      onWatched()
    }
    if (Date.now() - lastSave.current > 4000) {
      lastSave.current = Date.now()
      save()
    }
  }

  const onLoaded = () => {
    const el = ref.current
    if (resume.current > 0 && resume.current < el.duration - 5) el.currentTime = resume.current
    el.playbackRate = speed
  }

  const onError = () => {
    // A resized copy can fail for large files, so fall back to the file as uploaded.
    if (api.qualities && quality !== 'original') setQuality('original')
    else setBroken(true)
  }

  return (
    <div className={`stage ${glow ? 'glowing' : ''}`}>
      <canvas ref={canvas} className="ambient" width="32" height="18" aria-hidden="true" />
      <div className="screen">
        {broken ? (
          <p className="broken">This video could not be played. Check your connection and reload.</p>
        ) : (
          <video
            ref={ref}
            src={src || undefined}
            poster={video.poster || undefined}
            controls
            playsInline
            preload="metadata"
            crossOrigin={api.live ? 'anonymous' : undefined}
            onLoadedMetadata={onLoaded}
            onTimeUpdate={onTime}
            onPause={() => { resume.current = ref.current.currentTime; save() }}
            onError={() => src && onError()}
            aria-label={video.title}
          >
            {captions && <track kind="captions" src={captions} srcLang="en" label="Subtitles" default />}
          </video>
        )}
      </div>
      <div className="player-tools">
        <label>
          Speed
          <select value={speed} onChange={(e) => { const s = Number(e.target.value); setSpeed(s); prefs.set('speed', s) }}>
            {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
          </select>
        </label>
        {api.qualities && (
          <label>
            Quality
            <select value={quality} onChange={(e) => { resume.current = ref.current?.currentTime ?? 0; setQuality(e.target.value) }}>
              {QUALITIES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}
              <option value="original">Original</option>
            </select>
          </label>
        )}
        <label className="check">
          <input type="checkbox" checked={glow} onChange={(e) => { setGlow(e.target.checked); prefs.set('glow', e.target.checked) }} />
          Afterglow
        </label>
        <span className="keys">Keys: K play · J / L skip · M mute · F full screen</span>
      </div>
    </div>
  )
}
