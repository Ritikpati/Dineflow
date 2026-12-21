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
    // Android: download the APK from the public folder.
    if (/android/i.test(navigator.userAgent)) {
      const a = document.createElement('a')
      a.href = '/dineflow.apk'
      a.download = 'dineflow.apk'
      document.body.appendChild(a)
      a.click()
      a.remove()
      return
    }

    // iPhone and iPad cannot install APK files.
    if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
      alert('In Safari, tap Share, then "Add to Home Screen".')
      return
    }

    // Laptop or desktop: use the browser's own install popup.
    if (!prompt) {
      alert('Open your browser menu, then choose "Install app".')
      return
    }
    prompt.prompt()
    await prompt.userChoice
    saved = null
    setPrompt(null)
  }

  return (
    <button type="button" onClick={install} className="btn fixed bottom-4 right-4 z-40 shadow-lg">
      📲 Install App
    </button>
  )
}