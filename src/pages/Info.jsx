import { useApp } from '../app-context.js'
import { Empty } from '../components/ui.jsx'

export function About() {
  const { api } = useApp()
  return (
    <div className="narrow prose">
      <h1>About Afterglow</h1>
      <p>Afterglow is a place to upload, watch and talk about videos. It installs on a phone like an app.</p>
      {!api.live && (
        <>
          <h2>Preview mode</h2>
          <p>This copy is not yet connected to its online services. Everything you do, including uploads, is stored only in this browser. Nobody else can see it.</p>
        </>
      )}
      <h2>What is stored</h2>
      {api.live ? (
        <ul>
          <li>Your email address and password are handled by Google Firebase Authentication.</li>
          <li>Your display name, videos, comments, likes, subscriptions and playlists are stored in Google Cloud Firestore.</li>
          <li>Video files are stored and delivered by Cloudinary.</li>
          <li>Watch history, resume points and your theme stay on your device.</li>
        </ul>
      ) : (
        <p>Nothing leaves your device.</p>
      )}
      <p>There are no adverts and no tracking scripts. Videos and comments you publish are public.</p>
      <h2>Fair use</h2>
      <p>Upload only what you made or have permission to share. Use the Report button for anything that should not be here.</p>
    </div>
  )
}

export function NotFound() {
  return <Empty title="Nothing playing here" action={<a className="btn btn-primary" href="#/">Back home</a>}>That page does not exist.</Empty>
}
