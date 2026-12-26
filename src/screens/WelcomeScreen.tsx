import { useState } from 'react'
import { useApp } from '../state/AppStore'
import { CURRENCIES, CURRENCY_NAME, type Currency } from '../lib/money'

export default function WelcomeScreen() {
  const { startDemo, startFresh } = useApp()
  const [fresh, setFresh] = useState(false)
  const [cur, setCur] = useState<Currency>('USD')
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn() } finally { setBusy(false) } }

  if (fresh) {
    return (
      <section className="welcome">
        <h1>Your money</h1>
        <p className="muted">Totals show in this currency. You can change it later.</p>
        <div className="chips" role="radiogroup" aria-label="Currency">
          {CURRENCIES.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={cur === c} className={cur === c ? 'chip on' : 'chip'} onClick={() => setCur(c)}>{c}</button>
          ))}
        </div>
        <p className="small muted">{CURRENCY_NAME[cur]}. The full four-step setup arrives in step 4.</p>
        <button className="btn pri block" disabled={busy} onClick={() => run(() => startFresh({ cur, allowance: 0, picked: [], rows: {}, rem: [3, 0], time: '09:00', digest: true, checks: { notif: false, alarms: false, battery: false }, brand: 'Samsung' }))}>Start with no subscriptions</button>
        <button className="link" onClick={() => setFresh(false)}>Back</button>
      </section>
    )
  }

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
