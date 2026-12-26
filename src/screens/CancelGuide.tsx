import { useNavigate, useParams } from 'react-router-dom'
import { Sheet, Tag } from '../components/ui'
import { useLoaded } from '../state/AppStore'
import { CANCEL_GUIDES, catalogFor } from '../lib/catalog'
import { addDays, fmtDay, fmtShort, parseISO, toISO } from '../lib/dates'
import { inTrial, nextCharge } from '../lib/subs'
import { cancelSub, setCancelBy } from '../lib/actions'

export default function CancelGuide() {
  const { id } = useParams()
  const { state, now, ctx, money, update, showToast } = useLoaded()
  const navigate = useNavigate()
  const s = state.subs.find((x) => x.id === id)
  if (!s) return <Sheet title="Not found"><p className="empty">This subscription was deleted.</p></Sheet>

  const c = catalogFor(s.name)
  const steps = (c && CANCEL_GUIDES[c.n]) ?? [
    `Open ${s.name} on the web or in its app and sign in.`, 'Go to Settings, then Account or Billing.',
    'Find Subscription or Membership and choose Cancel.', 'Confirm, and keep the confirmation email or screenshot.',
  ]
  const n = nextCharge(s, now)
  const deadline = inTrial(s, now) ? parseISO(s.trial!.cancelBy) : n ? addDays(n, -1) : null
  const dl = deadline ? toISO(deadline) : ''
  const active = s.status !== 'cancelled'

  const remind = async () => {
    await update((st) => setCancelBy(st, s.id, dl))
    showToast('Reminder set', `We’ll remind you on ${fmtDay(deadline!)}`)
  }
  const done = async () => {
    let saved = 0, wasTrial = false
    await update((st) => { const r = cancelSub(st, s.id, ctx); saved = r.saved; wasTrial = r.wasTrial; return r.state })
    showToast(`Nice. ${money(saved)}/mo saved`, wasTrial ? 'Trial beaten' : 'Added to your savings')
    navigate(-1)
  }

  return (
    <Sheet title={`Cancel ${s.name}`}>
      <div className="chips"><Tag>About 2 min</Tag><Tag kind="good">Easy</Tag><Tag>Works offline</Tag></div>
      {!active && <div className="alert good"><div className="grow"><b>Already cancelled</b><p className="small">You marked this cancelled{s.endedAt ? ` on ${fmtShort(parseISO(s.endedAt))}` : ''}.</p></div></div>}
      {active && deadline && (
        <div className="alert trial">
          <div className="grow"><b>Cancel before {fmtDay(addDays(deadline, 1))}</b><p className="small">That skips the next {money(s.price, s.cur)} charge.</p></div>
          <button className="btn sm" onClick={remind} disabled={s.cancelBy === dl}>{s.cancelBy === dl ? 'Reminder set' : `Remind me ${fmtShort(deadline)}`}</button>
        </div>
      )}
      <p className="label">Steps</p>
      <div className="card"><ol className="steps">{steps.map((x) => <li key={x}>{x}</li>)}</ol></div>
      <details className="card">
        <summary className="strong">Paying through Google Play or the App Store?</summary>
        <ol className="steps mt">
          <li>Google Play: open Play Store › profile › Payments &amp; subscriptions › Subscriptions › {s.name} › Cancel.</li>
          <li>iPhone: Settings › your name › Subscriptions › {s.name} › Cancel Subscription.</li>
        </ol>
      </details>
      {c?.url && <a className="btn block" href={c.url} target="_blank" rel="noopener noreferrer">Open cancel page ↗</a>}
      {active && <button className="btn pri block" onClick={done}>I cancelled it</button>}
      <p className="small muted center">Tip: keep a screenshot of the confirmation in case you’re charged anyway.</p>
    </Sheet>
  )
}
