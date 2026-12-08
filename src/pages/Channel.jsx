import { useEffect } from 'react'
import { friendlyError, useApp, useAsync } from '../app-context.js'
import Subscribe from '../components/Subscribe.jsx'
import { Button, Empty, Skeleton } from '../components/ui.jsx'
import { Grid } from '../components/VideoCard.jsx'
import { plural } from '../lib/video.js'

export default function Channel({ id }) {
  const { api } = useApp()
  const state = useAsync(async () => {
    const [channel, { items }] = await Promise.all([api.getChannel(id), api.listVideos({ ownerId: id })])
    return { channel, items }
  }, [id])
  const name = state.data?.channel?.name
  useEffect(() => {
    if (name) document.title = `${name} · Afterglow`
  }, [name])

  if (state.loading && !state.data) return <Skeleton />
  if (state.error) return <Empty title="This channel did not load" action={<Button onClick={state.reload}>Try again</Button>}>{friendlyError(state.error)}</Empty>
  const { channel, items } = state.data
  if (!channel) return <Empty title="Channel not found" action={<a className="btn btn-primary" href="#/">Back home</a>}>This creator does not exist.</Empty>

  return (
    <>
      <div className="channel-head">
        <span className="avatar large" aria-hidden="true">{channel.name.slice(0, 1).toUpperCase()}</span>
        <div>
          <h1>{channel.name}</h1>
          <p>{plural(items.length, 'video')}</p>
          {channel.bio && <p className="body">{channel.bio}</p>}
        </div>
        <Subscribe creatorId={id} />
      </div>
      {items.length ? <Grid videos={items} /> : <p className="hint">No videos yet.</p>}
    </>
  )
}
