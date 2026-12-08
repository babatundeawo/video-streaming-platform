import { useState } from 'react'
import { friendlyError, useApp, useAsync } from '../app-context.js'
import { Button, Empty, Skeleton } from '../components/ui.jsx'
import { Grid } from '../components/VideoCard.jsx'
import { clearHistory, getHistory } from '../lib/device.js'

export default function Library() {
  const { api, user, attempt } = useApp()
  const [history, setHistory] = useState(getHistory)
  const state = useAsync(async () => {
    const library = await api.getLibrary()
    const ids = [...new Set([...history.slice(0, 12).map((h) => h.id), ...library.watchLater, ...library.playlists.flatMap((p) => p.ids)])].slice(0, 60)
    const found = await Promise.all(ids.map((id) => api.getVideo(id)))
    return { library, byId: new Map(found.filter(Boolean).map((v) => [v.id, v])) }
  }, [user?.uid, history.length])

  if (state.loading && !state.data) return <Skeleton />
  if (state.error) return <Empty title="Your library did not load" action={<Button onClick={state.reload}>Try again</Button>}>{friendlyError(state.error)}</Empty>

  const { library, byId } = state.data
  const pick = (ids) => ids.map((id) => byId.get(id)).filter(Boolean)
  const progress = Object.fromEntries(history.map((h) => [h.id, h.progress]))
  const watched = pick(history.map((h) => h.id))
  const later = pick(library.watchLater)

  const removePlaylist = async (index) => {
    if (!window.confirm('Delete this playlist? The videos stay on the site.')) return
    const next = { ...library, playlists: library.playlists.filter((_, i) => i !== index) }
    if (await attempt(() => api.saveLibrary(next), 'Playlist deleted')) state.reload()
  }

  return (
    <>
      <h1>Library</h1>
      <section>
        <div className="page-head">
          <h2>Watch history</h2>
          {history.length > 0 && <Button variant="ghost" onClick={() => { clearHistory(); setHistory([]) }}>Clear history</Button>}
        </div>
        {watched.length ? <Grid videos={watched} progress={progress} /> : <p className="hint">Videos you watch on this device appear here.</p>}
      </section>
      <section>
        <h2>Watch later</h2>
        {!user ? <p className="hint"><a href="#/signin?next=/library">Sign in</a> to save videos and make playlists.</p> : later.length ? <Grid videos={later} /> : <p className="hint">Tap Save under a video to keep it here.</p>}
      </section>
      {library.playlists.map((p, i) => (
        <section key={`${p.name}-${i}`}>
          <div className="page-head">
            <h2>{p.name}</h2>
            <Button variant="ghost" onClick={() => removePlaylist(i)}>Delete playlist</Button>
          </div>
          {pick(p.ids).length ? <Grid videos={pick(p.ids)} /> : <p className="hint">This playlist is empty.</p>}
        </section>
      ))}
    </>
  )
}
