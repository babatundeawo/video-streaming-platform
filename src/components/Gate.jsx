import { useApp } from '../app-context.js'
import { Empty } from './ui.jsx'

/** Shows children only to signed-in people; the database rules enforce the same on the server side. */
export default function Gate({ title, children }) {
  const { user } = useApp()
  if (user) return children
  return (
    <Empty title={title} action={<a className="btn btn-primary" href={`#/signin?next=${encodeURIComponent(window.location.hash.slice(1))}`}>Sign in</a>}>
      You need an account for this part.
    </Empty>
  )
}
