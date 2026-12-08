import { useState } from 'react'
import { friendlyError, useApp, useAsync } from '../app-context.js'
import { plural, timeAgo } from '../lib/video.js'
import { Button, Skeleton } from './ui.jsx'

function Composer({ initial = '', label, submitLabel, onSubmit, onCancel }) {
  const [text, setText] = useState(initial)
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!text.trim()) return
    setBusy(true)
    if (await onSubmit(text.trim())) setText('')
    setBusy(false)
  }
  return (
    <form className="composer" onSubmit={submit}>
      <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={2} aria-label={label} placeholder={label} />
      <div className="row">
        <Button type="submit" busy={busy} disabled={!text.trim()}>{submitLabel}</Button>
        {onCancel && <Button variant="ghost" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  )
}

export default function Comments({ video, admin }) {
  const { api, user, attempt } = useApp()
  const list = useAsync(() => api.listComments(video.id), [video.id])
  const [editing, setEditing] = useState(null)

  const act = async (action, message) => {
    const ok = await attempt(action, message)
    if (ok) list.reload()
    return ok
  }
  const comments = list.data ?? []

  return (
    <section className="comments" aria-labelledby="comments-title">
      <h2 id="comments-title">{list.data ? plural(comments.length, 'comment') : 'Comments'}</h2>
      {!user && <p><a href={`#/signin?next=/watch/${video.id}`}>Sign in</a> to join the conversation.</p>}
      {user && !user.verified && <p><a href="#/account">Verify your email</a> to comment.</p>}
      {user?.verified && <Composer label="Add a comment" submitLabel="Comment" onSubmit={(t) => act(() => api.addComment(video.id, t))} />}
      {list.loading && !list.data && <Skeleton count={1} />}
      {list.error && <p className="error">{friendlyError(list.error)} <Button variant="ghost" onClick={list.reload}>Retry</Button></p>}
      <ul>
        {comments.map((c) => (
          <li key={c.id}>
            <p className="meta"><strong>{c.authorName}</strong> {timeAgo(c.createdAt)}{c.editedAt ? ' (edited)' : ''}</p>
            {editing === c.id ? (
              <Composer
                initial={c.text}
                label="Edit your comment"
                submitLabel="Save"
                onCancel={() => setEditing(null)}
                onSubmit={async (t) => {
                  const ok = await act(() => api.editComment(video.id, c.id, t), 'Comment updated')
                  if (ok) setEditing(null)
                  return ok
                }}
              />
            ) : (
              <p className="body">{c.text}</p>
            )}
            {user && editing !== c.id && (
              <div className="row">
                {user.uid === c.authorId && <Button variant="ghost" onClick={() => setEditing(c.id)}>Edit</Button>}
                {(user.uid === c.authorId || user.uid === video.ownerId || admin) && (
                  <Button variant="ghost" onClick={() => window.confirm('Delete this comment?') && act(() => api.deleteComment(video.id, c.id), 'Comment deleted')}>Delete</Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
