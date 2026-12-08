import { useEffect, useState } from 'react'
import { friendlyError, useApp, useAsync } from '../app-context.js'
import Gate from '../components/Gate.jsx'
import { Button, Empty, Skeleton } from '../components/ui.jsx'
import { Grid } from '../components/VideoCard.jsx'
import { prefs } from '../lib/device.js'

function Feed() {
  const { api, user } = useApp()
  const [seen] = useState(() => prefs.get('subs-seen', 0))
  const state = useAsync(async () => {
    const ids = await api.listSubscriptions()
    const [{ items }, channels] = await Promise.all([
      ids.length ? api.listVideos({ pageSize: 100 }) : { items: [] },
      Promise.all(ids.map((id) => api.getChannel(id))),
    ])
    return { channels: channels.filter(Boolean), videos: items.filter((v) => ids.includes(v.ownerId)) }
  }, [user.uid])

  useEffect(() => {
    if (state.data) prefs.set('subs-seen', Date.now())
  }, [state.data])

  if (state.loading && !state.data) return <Skeleton />
  if (state.error) return <Empty title="Subscriptions did not load" action={<Button onClick={state.reload}>Try again</Button>}>{friendlyError(state.error)}</Empty>
  const { channels, videos } = state.data
  if (!channels.length) {
    return <Empty title="No subscriptions yet" action={<a className="btn btn-primary" href="#/">Find creators</a>}>Subscribe to a creator and their new uploads show up here.</Empty>
  }
  const fresh = seen ? videos.filter((v) => v.createdAt > seen).length : 0

  return (
    <>
      <h1>Subscriptions</h1>
      <nav className="chips" aria-label="Creators you follow">
        {channels.map((c) => <a key={c.uid} href={`#/channel/${c.uid}`}>{c.name}</a>)}
      </nav>
      {fresh > 0 && <p className="fresh" role="status">{fresh} new since your last visit</p>}
      {videos.length ? <Grid videos={videos} /> : <p className="hint">No recent uploads from these creators.</p>}
    </>
  )
}

export default function Subscriptions() {
  return (
    <Gate title="Sign in to see your subscriptions">
      <Feed />
    </Gate>
  )
}
