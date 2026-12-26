import { useState } from 'react'
import { useApp } from '../state/AppStore'
import Onboarding from './Onboarding'

export default function WelcomeScreen() {
  const { startDemo } = useApp()
  const [fresh, setFresh] = useState(false)
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn() } finally { setBusy(false) } }

  if (fresh) return <Onboarding onCancel={() => setFresh(false)} />

  return (
    <section className="welcome">
      <div className="mark" aria-hidden="true">S</div>
      <h1 className="hero-title">Every subscription, on one calendar.</h1>
      <p className="muted">Catch free trials before they charge, split costs with friends, and see what you really pay.</p>
      <button className="btn pri block" disabled={busy} onClick={() => run(startDemo)}>Try it with example data</button>
      <button className="btn block" disabled={busy} onClick={() => setFresh(true)}>Start fresh with my own subs</button>
      <p className="small muted center">Free. No ads. No sign-up. Your data stays on this device.</p>
    </section>
  )
}
