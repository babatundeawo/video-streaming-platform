import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppContext, friendlyError } from './app-context.js'
import { Header, Footer, TabBar } from './components/Layout.jsx'
import Pwa from './components/Pwa.jsx'
import { Button, Empty, HomeSkeleton, Skeleton } from './components/ui.jsx'
import { loadBackend } from './data/index.js'
import { go, useRoute } from './lib/router.js'
import Account from './pages/Account.jsx'
import Auth from './pages/Auth.jsx'
import Channel from './pages/Channel.jsx'
import Home from './pages/Home.jsx'
import { About, NotFound } from './pages/Info.jsx'
import Library from './pages/Library.jsx'
import Studio from './pages/Studio.jsx'
import Subscriptions from './pages/Subscriptions.jsx'
import Upload from './pages/Upload.jsx'
import Watch from './pages/Watch.jsx'

const TITLES = { upload: 'Upload', studio: 'Studio', library: 'Library', subscriptions: 'Subscriptions', signin: 'Sign in', account: 'Account', about: 'About' }

export default function App() {
  const [api, setApi] = useState(null)
  const [user, setUser] = useState(undefined)
  const [failed, setFailed] = useState(false)
  const [toast, setToast] = useState('')
  const route = useRoute()
  const page = route.parts[0] ?? ''
  const main = useRef(null)
  const first = useRef(true)

  useEffect(() => {
    let off
    loadBackend().then(
      (backend) => {
        setApi(backend)
        off = backend.onAuth(setUser)
      },
      () => setFailed(true),
    )
    return () => off?.()
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(''), 5000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (page !== 'watch' && page !== 'channel') document.title = TITLES[page] ? `${TITLES[page]} · Afterglow` : 'Afterglow: watch and share videos'
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo(0, 0)
    // Move focus to the new page for keyboard and screen reader users, without stealing it from the search box.
    if (document.activeElement?.type !== 'search') main.current?.focus({ preventScroll: true })
  }, [route.path, page])

  /** Runs an action, showing any problem as a message. Returns true when it worked. */
  const attempt = useCallback(async (action, success) => {
    try {
      await action()
      if (success) setToast(success)
      return true
    } catch (error) {
      setToast(friendlyError(error))
      return false
    }
  }, [])

  /** Sends signed-out people to sign in first. */
  const requireUser = useCallback(() => {
    if (user) return true
    go(`/signin?next=${encodeURIComponent(window.location.hash.slice(1) || '/')}`)
    return false
  }, [user])

  const value = useMemo(() => ({ api, user, notify: setToast, attempt, requireUser }), [api, user, attempt, requireUser])

  let screen
  if (failed) {
    screen = (
      <Empty title="Could not start" action={<Button onClick={() => window.location.reload()}>Try again</Button>}>
        Part of the app did not download. Check your connection.
      </Empty>
    )
  } else if (!api || user === undefined) {
    screen = page ? <Skeleton /> : <><div className="chips chips-space" /><HomeSkeleton /></>
  }
  else if (!page) screen = <Home route={route} />
  else if (page === 'watch' && route.parts[1]) screen = <Watch key={route.parts[1]} id={route.parts[1]} />
  else if (page === 'channel' && route.parts[1]) screen = <Channel key={route.parts[1]} id={route.parts[1]} />
  else if (page === 'upload') screen = <Upload />
  else if (page === 'studio') screen = <Studio />
  else if (page === 'library') screen = <Library />
  else if (page === 'subscriptions') screen = <Subscriptions />
  else if (page === 'signin') screen = <Auth next={route.query.get('next') ?? '/'} />
  else if (page === 'account') screen = <Account />
  else if (page === 'about') screen = <About />
  else screen = <NotFound />

  return (
    <AppContext.Provider value={value}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus() }}>Skip to content</a>
      <Header route={route} />
      <main id="main" ref={main} tabIndex={-1}>{screen}</main>
      <Footer />
      <TabBar route={route} />
      <div className="toast-region" role="status" aria-live="polite">{toast && <div className="toast">{toast}</div>}</div>
      <Pwa />
    </AppContext.Provider>
  )
}
