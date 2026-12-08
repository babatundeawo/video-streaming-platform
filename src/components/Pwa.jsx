import { useEffect, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { prefs } from '../lib/device.js'
import { Button, Dialog } from './ui.jsx'

const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Install prompt, iPhone instructions, update notice and offline notice. */
export default function Pwa() {
  const [offline, setOffline] = useState(!navigator.onLine)
  const [update, setUpdate] = useState(null)
  const [prompt, setPrompt] = useState(null)
  const [offer, setOffer] = useState(false)
  const [guide, setGuide] = useState(false)

  useEffect(() => {
    const apply = registerSW({
      onNeedRefresh: () => setUpdate(() => () => apply(true)),
      onRegisteredSW: (_, reg) => reg && setInterval(() => navigator.onLine && reg.update(), 3600000),
    })
    const network = () => setOffline(!navigator.onLine)
    const before = (e) => {
      e.preventDefault()
      setPrompt(e)
    }
    const installed = () => setOffer(false)
    window.addEventListener('online', network)
    window.addEventListener('offline', network)
    window.addEventListener('beforeinstallprompt', before)
    window.addEventListener('appinstalled', installed)
    // Offer installation after the visitor has had a moment to look around, never twice once dismissed.
    const timer = setTimeout(() => !standalone() && !prefs.get('install-dismissed', false) && setOffer(true), 30000)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('online', network)
      window.removeEventListener('offline', network)
      window.removeEventListener('beforeinstallprompt', before)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])

  const dismiss = () => {
    prefs.set('install-dismissed', true)
    setOffer(false)
    setGuide(false)
  }
  const install = async () => {
    if (!prompt) return setGuide(true)
    prompt.prompt()
    await prompt.userChoice
    dismiss()
  }

  return (
    <div className="notices">
      {offline && <div className="notice" role="status">You are offline. Videos need a connection to load.</div>}
      {update && (
        <div className="notice" role="status">
          A new version is ready. <Button onClick={update}>Refresh</Button>
        </div>
      )}
      {offer && (prompt || isIos()) && (
        <div className="notice" role="region" aria-label="Install the app">
          Add Afterglow to your home screen.
          <Button onClick={install}>Install</Button>
          <Button variant="ghost" onClick={dismiss}>Not now</Button>
        </div>
      )}
      {guide && (
        <Dialog title="Install on iPhone or iPad" onClose={dismiss}>
          <ol className="ios-steps">
            <li><span aria-hidden="true">⬆️</span> In Safari, tap the <strong>Share</strong> button.</li>
            <li><span aria-hidden="true">➕</span> Scroll down and tap <strong>Add to Home Screen</strong>.</li>
            <li><span aria-hidden="true">✅</span> Tap <strong>Add</strong>. Afterglow now opens like an app.</li>
          </ol>
        </Dialog>
      )}
    </div>
  )
}
