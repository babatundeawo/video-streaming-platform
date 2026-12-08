import { useEffect, useState } from 'react'
import { friendlyError, useApp, useAsync } from '../app-context.js'
import Comments from '../components/Comments.jsx'
import Icon from '../components/Icon.jsx'
import Player from '../components/Player.jsx'
import Subscribe from '../components/Subscribe.jsx'
import { Button, Dialog, Empty, Field, Skeleton } from '../components/ui.jsx'
import VideoCard from '../components/VideoCard.jsx'
import { getHistory } from '../lib/device.js'
import { plural, recommend, timeAgo } from '../lib/video.js'

function SaveDialog({ videoId, onClose }) {
  const { api, attempt } = useApp()
  const library = useAsync(() => api.getLibrary(), [])
  const [name, setName] = useState('')
  const [draft, setDraft] = useState(null)
  const data = draft ?? library.data

  // Show the change at once; undo it if saving fails.
  const save = async (next) => {
    setDraft(next)
    if (!(await attempt(() => api.saveLibrary(next)))) setDraft(data)
  }
  const toggle = (list) => (list.includes(videoId) ? list.filter((v) => v !== videoId) : [...list, videoId])
  const create = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    save({ ...data, playlists: [...data.playlists, { name: name.trim().slice(0, 60), ids: [videoId] }] })
    setName('')
  }

  return (
    <Dialog title="Save video" onClose={onClose}>
      {!data ? <p>{library.error ? friendlyError(library.error) : 'Loading…'}</p> : (
        <>
          <label className="check">
            <input type="checkbox" checked={data.watchLater.includes(videoId)} onChange={() => save({ ...data, watchLater: toggle(data.watchLater) })} />
            Watch later
          </label>
          {data.playlists.map((p, i) => (
            <label className="check" key={`${p.name}-${i}`}>
              <input type="checkbox" checked={p.ids.includes(videoId)} onChange={() => save({ ...data, playlists: data.playlists.map((x, j) => (j === i ? { ...x, ids: toggle(x.ids) } : x)) })} />
              {p.name}
            </label>
          ))}
          <form className="row" onSubmit={create}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New playlist name" aria-label="New playlist name" maxLength={60} />
            <Button type="submit" variant="secondary">Create</Button>
          </form>
        </>
      )}
    </Dialog>
  )
}

function ReportDialog({ videoId, onClose }) {
  const { api, attempt } = useApp()
  const [reason, setReason] = useState('')
  const send = async (e) => {
    e.preventDefault()
    if (await attempt(() => api.reportVideo(videoId, reason.trim()), 'Report sent. Thank you.')) onClose()
  }
  return (
    <Dialog title="Report this video" onClose={onClose}>
      <form onSubmit={send}>
        <Field label="What is wrong with it?" as="textarea" rows={3} required minLength={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
        <Button type="submit">Send report</Button>
      </form>
    </Dialog>
  )
}

export default function Watch({ id }) {
  const { api, user, attempt, requireUser, notify } = useApp()
  const page = useAsync(async () => {
    const video = await api.getVideo(id)
    if (!video) return { video }
    const feed = await api.listVideos().catch(() => ({ items: [] }))
    return { video, others: recommend(feed.items, video, getHistory().map((h) => h.category)) }
  }, [id])
  const mine = useAsync(async () => ({ liked: await api.isLiked(id), admin: await api.isAdmin() }), [id, user?.uid])
  const [like, setLike] = useState(null)
  const [dialog, setDialog] = useState('')
  const [views, setViews] = useState(0)
  const video = page.data?.video

  useEffect(() => {
    if (video) document.title = `${video.title} · Afterglow`
  }, [video])

  if (page.loading && !page.data) return <Skeleton count={1} />
  if (page.error) return <Empty title="This video did not load" action={<Button onClick={page.reload}>Try again</Button>}>{friendlyError(page.error)}</Empty>
  if (!video) return <Empty title="Video not found" action={<a className="btn btn-primary" href="#/">Back home</a>}>It may have been removed.</Empty>

  const liked = like ?? mine.data?.liked ?? false
  const likes = video.likes + (like === null ? 0 : Number(like) - Number(mine.data?.liked ?? false))

  const toggleLike = async () => {
    if (!requireUser()) return
    const next = !liked
    setLike(next)
    if (!(await attempt(() => api.setLiked(id, next)))) setLike(!next)
  }
  const share = async () => {
    const data = { title: video.title, url: window.location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else {
        await navigator.clipboard.writeText(data.url)
        notify('Link copied')
      }
    } catch (e) {
      if (e.name !== 'AbortError') notify('Copy the address from your browser to share it.')
    }
  }
  const download = () => attempt(async () => {
    const a = document.createElement('a')
    a.href = await api.downloadUrl(video)
    a.download = `${video.title}.mp4`
    a.click()
  })
  const watched = () => {
    if (user) api.recordView(id).then((counted) => counted && setViews(1), () => {})
  }

  return (
    <div className="watch">
      <div className="watch-main">
        <Player video={video} onWatched={watched} />
        <h1>{video.title}</h1>
        <div className="byline">
          <a className="channel-link" href={`#/channel/${video.ownerId}`}>
            <span className="avatar" aria-hidden="true">{video.ownerName.slice(0, 1).toUpperCase()}</span>
            {video.ownerName}
          </a>
          <Subscribe creatorId={video.ownerId} />
        </div>
        <div className="actions">
          <Button variant="secondary" onClick={toggleLike} aria-pressed={liked} aria-label={`${liked ? 'Remove like' : 'Like'}, ${plural(likes, 'like')}`}>
            <Icon name="heart" filled={liked} /> {likes}
          </Button>
          <Button variant="secondary" onClick={share}><Icon name="share" /> Share</Button>
          <Button variant="secondary" onClick={() => requireUser() && setDialog('save')}><Icon name="clock" /> Save</Button>
          {video.allowDownload && <Button variant="secondary" onClick={download}><Icon name="download" /> Download</Button>}
          {api.live && <Button variant="ghost" onClick={() => requireUser() && setDialog('report')}><Icon name="flag" /> Report</Button>}
        </div>
        <div className="description">
          <p className="meta">{plural(video.views + views, 'view')} · {timeAgo(video.createdAt)} · <a href={`#/?category=${video.category}`}>{video.category}</a></p>
          <p className="body">{video.description || 'No description.'}</p>
        </div>
        <Comments video={video} admin={mine.data?.admin} />
      </div>
      <aside aria-label="Up next">
        <h2>Up next</h2>
        {page.data.others.length ? page.data.others.map((v) => <VideoCard key={v.id} video={v} />) : <p className="hint">More videos will appear here as they are uploaded.</p>}
      </aside>
      {dialog === 'save' && <SaveDialog videoId={id} onClose={() => setDialog('')} />}
      {dialog === 'report' && <ReportDialog videoId={id} onClose={() => setDialog('')} />}
    </div>
  )
}
