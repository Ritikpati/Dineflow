import { useEffect, useState } from 'react'

// The browser can fire this before React has mounted, so catch it here.
let saved: any = null
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault()
  saved = e
  window.dispatchEvent(new Event('install-ready'))
})

export default function InstallApp() {
  const [prompt, setPrompt] = useState<any>(saved)
  const [hidden, setHidden] = useState(() => window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true)
  useEffect(() => {
    const ready = () => setPrompt(saved)
    const done = () => setHidden(true)
    window.addEventListener('install-ready', ready)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('install-ready', ready)
      window.removeEventListener('appinstalled', done)
    }
  }, [])
  if (hidden) return null
  async function install() {
    if (!prompt) {
      alert(/iphone|ipad|ipod/i.test(navigator.userAgent)
        ? 'In Safari, tap Share, then "Add to Home Screen".'
        : 'Open your browser menu, then tap "Install app" or "Add to Home screen".')
      return
    }
    prompt.prompt()
    await prompt.userChoice
    saved = null
    setPrompt(null)
  }
  return <button type="button" onClick={install} className="btn fixed bottom-4 right-4 z-40 shadow-lg">📲 Install App</button>
}
