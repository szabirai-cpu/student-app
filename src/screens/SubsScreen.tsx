import { Link } from 'react-router-dom'
import Screen from '../components/Screen'
import { useApp } from '../state/AppStore'
import { relativeLabel, today } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { inTrial, isActive, nextCharge, totalMonthlyFull, totalMonthlyYours } from '../lib/subs'

export default function SubsScreen() {
  const { state } = useApp()
  if (!state) return null
  const now = today()
  const ctx = { today: now, currency: state.settings.cur }
  const hidden = state.settings.hide
  const list = state.subs.filter(isActive)
    .map((s) => ({ s, next: inTrial(s, now) ? null : nextCharge(s, now) }))
    .sort((a, b) => (a.next?.getTime() ?? Infinity) - (b.next?.getTime() ?? Infinity))
  const full = totalMonthlyFull(state.subs, ctx)

  return (
    <Screen title="Subscriptions">
      <div className="grid2">
        <div className="card"><p className="label">Per month</p><p className="big">{formatMoney(full, ctx.currency, { hidden })}</p><p className="small muted">You pay {formatMoney(totalMonthlyYours(state.subs, ctx), ctx.currency, { hidden })} after splits</p></div>
        <div className="card"><p className="label">Per year</p><p className="big">{formatMoney(full * 12, ctx.currency, { hidden })}</p><p className="small muted">Trials not counted</p></div>
      </div>
      <div className="card tight">
        {list.length === 0 && <p className="empty">No subscriptions yet. <Link to="/add">Add your first one</Link></p>}
        {list.map(({ s, next }) => (
          <div className="row" key={s.id}>
            <div className="grow">
              <div className="t">{s.name}</div>
              <div className="s">{inTrial(s, now) ? `Free trial until ${s.trial!.ends}` : next ? `${s.cycle === 'year' ? 'Yearly' : s.cycle === 'week' ? 'Weekly' : 'Monthly'} · ${relativeLabel(next, now)}` : 'No upcoming charge'}</div>
            </div>
            <div className="amt">{formatMoney(s.price, s.cur, { hidden })}</div>
          </div>
        ))}
      </div>
      <p className="small muted">The full list with search, filters, shared subs and details comes in step 4.</p>
    </Screen>
  )
}
