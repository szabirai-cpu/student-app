import { useEffect, useState } from 'react'
import { Sheet } from '../components/ui'
import { ShareIcon } from '../components/Icons'
import { notifyStatus } from '../lib/notify'

interface InstallPrompt extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let saved: InstallPrompt | null = null
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); saved = e as InstallPrompt })

export default function InstallScreen() {
  const s = notifyStatus()
  const [prompt, setPrompt] = useState<InstallPrompt | null>(saved)
  const [done, setDone] = useState(s.standalone)
  useEffect(() => {
    const on = (e: Event) => { e.preventDefault(); saved = e as InstallPrompt; setPrompt(saved) }
    const installed = () => setDone(true)
    window.addEventListener('beforeinstallprompt', on)
    window.addEventListener('appinstalled', installed)
    return () => { window.removeEventListener('beforeinstallprompt', on); window.removeEventListener('appinstalled', installed) }
  }, [])

  return (
    <Sheet title="Install Subwise">
      {done ? <div className="alert good"><div className="grow"><b>Subwise is installed</b><p className="small">You’re using the installed app. Reminders can reach you here.</p></div></div> : (<>
        <p className="muted">Installing puts Subwise on your Home Screen like a normal app. It opens full screen, works offline, and on iPhone it’s needed for reminders.</p>
        {s.ios ? (
          <div className="card stack">
            <b>On iPhone or iPad</b>
            <ol className="steps">
              <li>Open this page in <b>Safari</b>.</li>
              <li>Tap the Share button <span className="inline-icon"><ShareIcon /></span> at the bottom of the screen.</li>
              <li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>
              <li>Open Subwise from your Home Screen, then allow notifications in Me › Reminder check.</li>
            </ol>
            <p className="small muted">Needs iOS 16.4 or later for reminders.</p>
          </div>
        ) : prompt ? (
          <button className="btn pri block" onClick={async () => { await prompt.prompt(); const r = await prompt.userChoice; if (r.outcome === 'accepted') setDone(true); saved = null; setPrompt(null) }}>Install app</button>
        ) : (
          <div className="card stack">
            <b>On Android (Chrome)</b>
            <ol className="steps"><li>Tap the ⋮ menu at the top right.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol>
            <b>On a computer (Chrome or Edge)</b>
            <ol className="steps"><li>Click the install icon at the right end of the address bar.</li></ol>
          </div>
        )}
      </>)}
    </Sheet>
  )
}
