import { useState } from 'react'
import { useApp } from '../app-context.js'
import Gate from '../components/Gate.jsx'
import { Button, Field } from '../components/ui.jsx'
import { go } from '../lib/router.js'

function Profile() {
  const { api, user, attempt, notify } = useApp()
  const [name, setName] = useState(user.name)
  const [bio, setBio] = useState(user.bio)
  const save = (e) => {
    e.preventDefault()
    if (!name.trim()) return notify('Enter a display name.')
    return attempt(() => api.updateProfile({ name, bio }), 'Profile saved')
  }
  return (
    <div className="narrow">
      <h1>Your account</h1>
      {user.email && <p className="hint">{user.email}</p>}
      {!user.verified && (
        <div className="verify">
          <p>Open the link we emailed you, then press “I have verified”. Check your spam folder too.</p>
          <div className="row">
            <Button onClick={() => attempt(() => api.refreshUser())}>I have verified</Button>
            <Button variant="secondary" onClick={() => attempt(() => api.resendVerification(), 'Email sent')}>Send again</Button>
          </div>
        </div>
      )}
      <form onSubmit={save}>
        <Field label="Display name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
        <Field label="About you" as="textarea" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={300} />
        <Button type="submit">Save profile</Button>
      </form>
      <p className="row">
        <a className="btn btn-secondary" href={`#/channel/${user.uid}`}>View my channel</a>
        <a className="btn btn-secondary" href="#/studio">Open studio</a>
        <Button variant="ghost" onClick={async () => (await attempt(() => api.signOut(), 'Signed out')) && go('/')}>Sign out</Button>
      </p>
    </div>
  )
}

export default function Account() {
  return (
    <Gate title="Sign in to see your account">
      <Profile />
    </Gate>
  )
}
