import { useState } from 'react'
import { useApp, useAsync } from '../app-context.js'
import { plural } from '../lib/video.js'
import { Button } from './ui.jsx'

export default function Subscribe({ creatorId }) {
  const { api, user, attempt, requireUser } = useApp()
  const state = useAsync(async () => {
    const [channel, subs] = await Promise.all([api.getChannel(creatorId), api.listSubscriptions()])
    return { channel, on: subs.includes(creatorId) }
  }, [creatorId, user?.uid])
  const [busy, setBusy] = useState(false)
  if (!state.data?.channel) return null
  const { channel, on } = state.data

  const flip = async () => {
    if (!requireUser()) return
    setBusy(true)
    if (await attempt(() => api.setSubscribed(creatorId, !on), on ? 'Unsubscribed' : `Subscribed to ${channel.name}`)) state.reload()
    setBusy(false)
  }

  return (
    <div className="subscribe">
      <span>{plural(channel.subscribers, 'subscriber')}</span>
      {user?.uid !== creatorId && (
        <Button variant={on ? 'secondary' : 'primary'} busy={busy} onClick={flip} aria-pressed={on}>{on ? 'Subscribed' : 'Subscribe'}</Button>
      )}
    </div>
  )
}
