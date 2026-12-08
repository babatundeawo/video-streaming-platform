import { useEffect, useRef, useState } from 'react'
import { friendlyError, useApp } from '../app-context.js'
import Gate from '../components/Gate.jsx'
import Icon from '../components/Icon.jsx'
import { Button } from '../components/ui.jsx'
import VideoFields from '../components/VideoFields.jsx'
import { go } from '../lib/router.js'
import { formatBytes, validateFile, validateMeta } from '../lib/video.js'

const EMPTY = { title: '', description: '', category: '', captions: '', allowDownload: false }

function Form() {
  const { api, user, notify } = useApp()
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [meta, setMeta] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [progress, setProgress] = useState(null)
  const [problem, setProblem] = useState('')
  const abort = useRef(null)
  const busy = progress !== null

  useEffect(() => {
    if (!busy) return undefined
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])
  useEffect(() => () => abort.current?.abort(), [])

  const pick = (chosen) => {
    if (!chosen || busy) return
    const error = validateFile(chosen)
    setFileError(error)
    setFile(error ? null : chosen)
    if (!error && !meta.title) setMeta({ ...meta, title: chosen.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 100) })
  }

  const submit = async (e) => {
    e.preventDefault()
    const found = validateMeta(meta)
    setErrors(found)
    if (!file) setFileError('Choose a video file.')
    if (!file || Object.keys(found).length) return
    setProblem('')
    setProgress(0)
    abort.current = new AbortController()
    try {
      const clean = { ...meta, title: meta.title.trim(), description: meta.description.trim() }
      const id = await api.publishVideo({ file, meta: clean, onProgress: setProgress, signal: abort.current.signal })
      notify('Your video is live')
      go(`/watch/${id}`)
    } catch (error) {
      if (error.name !== 'AbortError') setProblem(friendlyError(error))
      setProgress(null)
    }
  }

  if (!user.verified) {
    return (
      <div className="narrow">
        <h1>Verify your email first</h1>
        <p>Uploading is open to verified accounts. <a href="#/account">Go to your account</a> to finish.</p>
      </div>
    )
  }

  return (
    <form className="narrow upload" onSubmit={submit} noValidate>
      <h1>Upload a video</h1>
      <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}>
        <Icon name="upload" />
        <strong>{file ? file.name : 'Choose a video or drop it here'}</strong>
        <span>{file ? formatBytes(file.size) : 'MP4, MOV, AVI or WebM, up to 100 MB'}</span>
        <input type="file" accept="video/mp4,video/quicktime,video/x-msvideo,video/webm,.mp4,.mov,.avi,.webm" onChange={(e) => pick(e.target.files[0])} disabled={busy} />
      </label>
      {fileError && <p className="error" role="alert">{fileError}</p>}
      <fieldset disabled={busy}>
        <legend className="sr-only">Video details</legend>
        <VideoFields value={meta} errors={errors} onChange={setMeta} />
      </fieldset>
      {problem && <p className="error" role="alert">{problem}</p>}
      {busy ? (
        <div className="uploading">
          <progress value={progress} max={1} aria-label="Upload progress" />
          <span>{Math.round(progress * 100)}%</span>
          {api.live && <Button variant="secondary" onClick={() => abort.current.abort()}>Cancel</Button>}
        </div>
      ) : (
        <Button type="submit">Publish video</Button>
      )}
      <p className="hint">Only upload videos you made or have permission to share. {api.live ? 'Published videos are public.' : 'In preview mode the video stays on this device.'}</p>
    </form>
  )
}

export default function Upload() {
  return (
    <Gate title="Sign in to upload">
      <Form />
    </Gate>
  )
}
