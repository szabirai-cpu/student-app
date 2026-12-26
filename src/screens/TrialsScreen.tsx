import { useNavigate } from 'react-router-dom'
import { Avatar, Sheet } from '../components/ui'
import { useLoaded } from '../state/AppStore'
import { daysBetween, fmtDay, fmtShort, parseISO } from '../lib/dates'
import { convert } from '../lib/money'
import { inTrial, monthlyFull } from '../lib/subs'
import { keepTrial } from '../lib/actions'
import { perWord } from '../lib/format'

export default function TrialsScreen() {
  const { state, now, ctx, money, update, showToast } = useLoaded()
  const navigate = useNavigate()
  const main = state.settings.cur
  const trials = state.subs.filter((s) => inTrial(s, now)).sort((a, b) => a.trial!.ends.localeCompare(b.trial!.ends))
  const sum = trials.reduce((a, s) => a + monthlyFull(s, ctx), 0)

  return (
    <Sheet title="Free trials">
      <div className="card">
        <p className="label">If {trials.length === 2 ? 'both' : trials.length === 1 ? 'it' : `all ${trials.length}`} turn paid</p>
        <p className="big">+{money(sum)}/mo</p>
        <p className="small muted">You get an alert the day before each one ends.</p>
      </div>
      {trials.map((s) => {
        const n = daysBetween(now, parseISO(s.trial!.ends))
        return (
          <div key={s.id} className="card stack">
            <button className="row flat" onClick={() => navigate(`/sub/${s.id}`)}>
              <Avatar name={s.name} />
              <div className="grow"><div className="t">{s.name}</div><div className="s">Then {money(s.price, s.cur)}{perWord(s)}{s.cur !== main && ` (≈ ${money(convert(s.price, s.cur, main))})`}</div></div>
              <div className="r"><div className={n <= 3 ? 'amt danger' : 'amt'}>{n === 0 ? 'Today' : `${n} day${n > 1 ? 's' : ''}`}</div><div className="s">ends {fmtShort(parseISO(s.trial!.ends))}</div></div>
            </button>
            <p className="small muted">Cancel by {fmtDay(parseISO(s.trial!.cancelBy))}{s.trial!.days ? ` · ${s.trial!.days}-day trial` : ''}</p>
            <div className="grid2">
              <button className="btn soft" onClick={() => navigate(`/sub/${s.id}/cancel`)}>Cancel guide</button>
              <button className="btn" onClick={async () => { await update((st) => keepTrial(st, s.id, now)); showToast(`Kept ${s.name}`, 'It moves to your regular subscriptions') }}>Keep it</button>
            </div>
          </div>
        )
      })}
      {trials.length === 0 && <div className="card empty">No active trials. Mark one when you add a subscription.</div>}
      <p className="label">Ended</p>
      <div className="card tight">
        {[...state.endedTrials].reverse().map((e, i) => (
          <div key={i} className="row">
            <Avatar name={e.name} />
            <div className="grow t">{e.name}</div>
            <div className={e.outcome === 'cancelled' ? 'r small good-c strong' : 'r small muted'}>{e.outcome === 'cancelled' ? 'Cancelled in time' : `Kept${e.note ? ` · ${e.note}` : ''}`} · {fmtShort(parseISO(e.date))}</div>
          </div>
        ))}
        {state.endedTrials.length === 0 && <p className="empty small">None yet.</p>}
      </div>
    </Sheet>
  )
}
