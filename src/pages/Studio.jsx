import { useState } from 'react'
import { friendlyError, useApp, useAsync } from '../app-context.js'
import Gate from '../components/Gate.jsx'
import { Button, Dialog, Empty, Skeleton } from '../components/ui.jsx'
import VideoFields from '../components/VideoFields.jsx'
import { formatCount, timeAgo, validateMeta } from '../lib/video.js'

function Edit({ video, onClose, onSaved }) {
  const { api, attempt } = useApp()
  const [meta, setMeta] = useState({
    title: video.title, description: video.description, category: video.category, captions: video.captions, allowDownload: video.allowDownload,
  })
  const [errors, setErrors] = useState({})
  const save = async (e) => {
    e.preventDefault()
    const found = validateMeta(meta)
    setErrors(found)
    if (!Object.keys(found).length && (await attempt(() => api.updateVideo(video.id, meta), 'Saved'))) onSaved()
  }
  return (
    <Dialog title="Edit video" onClose={onClose}>
      <form onSubmit={save} noValidate>
        <VideoFields value={meta} errors={errors} onChange={setMeta} />
        <Button type="submit">Save changes</Button>
      </form>
    </Dialog>
  )
}

function Reports() {
  const { api, attempt } = useApp()
  const reports = useAsync(async () => ((await api.isAdmin()) ? api.listReports() : null), [])
  if (!reports.data) return null
  const remove = async (r) => {
    if (!window.confirm('Remove this video for everyone?')) return
    if (await attempt(async () => { await api.deleteVideo(r.videoId); await api.dismissReport(r.id) }, 'Video removed')) reports.reload()
  }
  return (
    <section>
      <h2>Reports (admin)</h2>
      {!reports.data.length && <p className="hint">No open reports.</p>}
      <ul className="rows">
        {reports.data.map((r) => (
          <li key={r.id}>
            <div><a href={`#/watch/${r.videoId}`}>Open video</a><p>{r.reason}</p></div>
            <div className="row">
              <Button variant="secondary" onClick={async () => (await attempt(() => api.dismissReport(r.id))) && reports.reload()}>Dismiss</Button>
              <Button variant="danger" onClick={() => remove(r)}>Remove video</Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Dashboard() {
  const { api, user, attempt } = useApp()
  const state = useAsync(async () => {
    const [{ items }, channel] = await Promise.all([api.listVideos({ ownerId: user.uid }), api.getChannel(user.uid)])
    return { items, subscribers: channel?.subscribers ?? 0 }
  }, [user.uid])
  const [editing, setEditing] = useState(null)

  if (state.loading && !state.data) return <Skeleton />
  if (state.error) return <Empty title="Your studio did not load" action={<Button onClick={state.reload}>Try again</Button>}>{friendlyError(state.error)}</Empty>
  const { items, subscribers } = state.data
  const total = (key) => items.reduce((n, v) => n + v[key], 0)
  const top = Math.max(1, ...items.map((v) => v.views))

  const remove = async (v) => {
    if (!window.confirm(`Delete “${v.title}”? This cannot be undone.`)) return
    if (await attempt(() => api.deleteVideo(v.id), 'Video deleted')) state.reload()
  }
  const exportCsv = () => {
    const cell = (s) => `"${String(s).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`
    const rows = [['Title', 'Category', 'Views', 'Likes'], ...items.map((v) => [v.title, v.category, v.views, v.likes])]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }))
    a.download = 'afterglow-videos.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <>
      <div className="page-head">
        <h1>Creator studio</h1>
        <div className="row">
          <a className="btn btn-primary" href="#/upload">Upload</a>
          {items.length > 0 && <Button variant="secondary" onClick={exportCsv}>Export CSV</Button>}
        </div>
      </div>
      <dl className="stats">
        {[['Videos', items.length], ['Views', total('views')], ['Likes', total('likes')], ['Subscribers', subscribers]].map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{formatCount(v)}</dd></div>
        ))}
      </dl>
      {!items.length && <Empty title="No videos yet">Your uploads and their numbers will appear here.</Empty>}
      <ul className="rows">
        {items.map((v) => (
          <li key={v.id}>
            {v.poster && <img src={v.poster} alt="" width="128" height="72" loading="lazy" />}
            <div className="grow">
              <a href={`#/watch/${v.id}`}>{v.title}</a>
              <p>{timeAgo(v.createdAt)} · {v.views} views · {v.likes} likes</p>
              <span className="meter" style={{ '--p': v.views / top }} aria-hidden="true" />
            </div>
            <div className="row">
              <Button variant="secondary" onClick={() => setEditing(v)}>Edit</Button>
              <Button variant="danger" onClick={() => remove(v)}>Delete</Button>
            </div>
          </li>
        ))}
      </ul>
      <Reports />
      {editing && <Edit video={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); state.reload() }} />}
    </>
  )
}

export default function Studio() {
  return (
    <Gate title="Sign in to open your studio">
      <Dashboard />
    </Gate>
  )
}
