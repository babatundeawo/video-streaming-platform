import { useEffect, useState } from 'react'
import { useApp } from '../app-context.js'
import { isLive } from '../data/config.js'
import { prefs } from '../lib/device.js'
import { go } from '../lib/router.js'
import Icon from './Icon.jsx'

function Search({ route }) {
  const [text, setText] = useState(route.query.get('q') ?? '')
  const [listening, setListening] = useState(false)
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
  const urlQuery = route.query.get('q') ?? ''
  useEffect(() => setText(urlQuery), [urlQuery])

  const submit = (q) => go(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : '/')
  const listen = () => {
    const rec = new Speech()
    rec.lang = navigator.language
    rec.onresult = (e) => submit(e.results[0][0].transcript)
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    setListening(true)
    rec.start()
  }

  return (
    <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); submit(text) }}>
      <Icon name="search" />
      <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? 'Listening…' : 'Search videos'} aria-label="Search videos" enterKeyHint="search" />
      {Speech && (
        <button type="button" className="icon-btn" onClick={listen} aria-label="Search by voice" aria-pressed={listening}>
          <Icon name="mic" />
        </button>
      )}
    </form>
  )
}

function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const flip = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    document.querySelector('meta[name="theme-color"]').content = next === 'light' ? '#faf8fc' : '#0e0b14'
    prefs.set('theme', next)
    setTheme(next)
  }
  return (
    <button type="button" className="icon-btn" onClick={flip} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  )
}

const NAV = [
  { to: '', label: 'Home', icon: 'home' },
  { to: 'subscriptions', label: 'Subs', icon: 'subs' },
  { to: 'upload', label: 'Upload', icon: 'plus' },
  { to: 'library', label: 'Library', icon: 'library' },
]

export function Header({ route }) {
  const { user } = useApp()
  const page = route.parts[0] ?? ''
  return (
    <>
      {!isLive && (
        <p className="preview-note">Preview mode: videos you add stay on this device. <a href="#/about">What this means</a></p>
      )}
      <header className="topbar">
        <a className="brand" href="#/" aria-label="Afterglow home">
          <img src="./icons/icon.svg" alt="" width="32" height="32" />
          <span>Afterglow</span>
        </a>
        <Search route={route} />
        <nav className="topnav" aria-label="Main">
          {NAV.slice(1).map((n) => (
            <a key={n.to} href={`#/${n.to}`} aria-current={page === n.to ? 'page' : undefined}>{n.to === 'subscriptions' ? 'Subscriptions' : n.label}</a>
          ))}
          {user && <a href="#/studio" aria-current={page === 'studio' ? 'page' : undefined}>Studio</a>}
        </nav>
        <ThemeToggle />
        {user ? (
          <a className="avatar" href="#/account" aria-label={`Your account, ${user.name}`}>{user.name.slice(0, 1).toUpperCase()}</a>
        ) : (
          <a className="btn btn-secondary signin" href="#/signin">Sign in</a>
        )}
      </header>
    </>
  )
}

export function TabBar({ route }) {
  const { user } = useApp()
  const page = route.parts[0] ?? ''
  const items = [...NAV, user ? { to: 'studio', label: 'Studio', icon: 'user' } : { to: 'signin', label: 'Sign in', icon: 'user' }]
  return (
    <nav className="tabbar" aria-label="Main, mobile">
      {items.map((n) => (
        <a key={n.to} href={`#/${n.to}`} aria-current={page === n.to ? 'page' : undefined}>
          <Icon name={n.icon} />
          <span>{n.label}</span>
        </a>
      ))}
    </nav>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <p>Afterglow: watch and share videos.</p>
      <p>
        <a href="#/about">About and privacy</a>
        <a href="https://github.com/babatundeawo/video-streaming-platform" target="_blank" rel="noopener noreferrer">Source code</a>
        <button type="button" className="link" onClick={() => window.scrollTo({ top: 0 })}>Back to top</button>
      </p>
    </footer>
  )
}
