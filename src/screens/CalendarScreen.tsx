import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Screen from '../components/Screen'
import HeaderIcons from '../components/HeaderIcons'
import SubRow from '../components/SubRow'
import { Seg } from '../components/ui'
import { BackIcon, ChevronIcon, NextIcon } from '../components/Icons'
import { useLoaded } from '../state/AppStore'
import { addMonths, daysBetween, fmtDay, fmtMonth, parseISO, relativeLabel, shortCountdown, toISO } from '../lib/dates'
import { balances, inTrial, isActive, monthEvents, monthTotals, nextCharge, priceHikeFor, totalMonthlyYours, trialsEndingWithin } from '../lib/subs'

export default function CalendarScreen() {
  const { state, now, ctx, money, update, showToast } = useLoaded()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'month' | 'timeline'>('month')
  const [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const [sel, setSel] = useState(toISO(now))
  const y = month.getFullYear(), m = month.getMonth()
  const isCurrent = y === now.getFullYear() && m === now.getMonth()
  const tot = monthTotals(state.subs, y, m, ctx)
  const curTot = monthTotals(state.subs, now.getFullYear(), now.getMonth(), ctx)
  const events = monthEvents(state.subs, y, m, ctx)
  const soon = trialsEndingWithin(state.subs, 7, now)
  const al = state.settings.allowance
  const pct = al ? Math.round((totalMonthlyYours(state.subs, ctx) / al) * 100) : null
  const b = balances(state.subs, ctx)

  const byDay = new Map<number, typeof events>()
  for (const e of events) byDay.set(e.date.getDate(), [...(byDay.get(e.date.getDate()) ?? []), e])
  const offset = (month.getDay() + 6) % 7
  const days = new Date(y, m + 1, 0).getDate()
  const selDate = parseISO(sel)
  const selEvents = selDate.getMonth() === m && selDate.getFullYear() === y ? byDay.get(selDate.getDate()) ?? [] : []

  const go = (n: number) => { const d = addMonths(month, n); setMonth(d); setSel(d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() ? toISO(now) : toISO(d)) }

  const upcoming = state.subs.filter(isActive)
    .map((s) => ({ s, d: inTrial(s, now) ? parseISO(s.trial!.ends) : nextCharge(s, now) }))
    .filter((x): x is { s: typeof x.s; d: Date } => !!x.d)
    .sort((a, b2) => a.d.getTime() - b2.d.getTime())
  const bucket = (d: Date) => {
    const n = daysBetween(now, d)
    if (n === 0) return 'Today'
    if (n <= 7) return 'This week'
    if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) return 'Later this month'
    return n <= 62 ? 'Next month' : 'Later'
  }

  return (
    <Screen title={mode === 'month' ? <>{fmtMonth(month)} <span className="muted thin">{y}</span></> : 'Coming up'} right={<HeaderIcons />}>
      {state.subs.map((s) => {
        const h = priceHikeFor(s, state.hikeDismissed)
        if (!h) return null
        return (
          <div className="alert bad" key={s.id}>
            <div className="grow">
              <b>{s.name} raised its price</b>
              <p className="small">The current price for this plan is {money(h.to, h.cur)}. You have {money(h.from, h.cur)} saved.</p>
              <div className="chips mt">
                <button className="btn sm pri" onClick={async () => { await update((st) => ({ ...st, subs: st.subs.map((x) => x.id === s.id ? { ...x, price: h.to, history: [...(x.history ?? []), { date: toISO(now), from: x.price, to: h.to }] } : x) })); showToast('Price updated', `${s.name} is now ${money(h.to, h.cur)}`) }}>Update to {money(h.to, h.cur)}</button>
                <button className="btn sm" onClick={() => update((st) => ({ ...st, hikeDismissed: [...st.hikeDismissed, s.id] }))}>Dismiss</button>
              </div>
            </div>
          </div>
        )
      })}
      {b.owe > 0 && (
        <button className="alert trial" onClick={() => navigate('/subs?seg=shared')}>
          <div className="grow"><b>You owe {money(b.owe)}</b><p className="small">{b.youOwe.map((d) => `${d.person} · ${d.sub.name}`).join(', ')}</p></div><ChevronIcon />
        </button>
      )}

      <div className="grid2">
        <div className="statcard"><span className="label">Due in {fmtMonth(mode === 'month' ? month : now)}</span><span className="big">{money((mode === 'month' ? tot : curTot).yours)}</span><span className="small muted">your share · {money((mode === 'month' ? tot : curTot).full)} before splits</span></div>
        <div className="statcard"><span className="label">Left to pay</span><span className="big">{money(isCurrent || mode !== 'month' ? curTot.left : month > now ? tot.yours : 0)}</span><span className="small muted">{isCurrent || mode !== 'month' ? 'from today to month end' : month > now ? 'whole month ahead' : 'month is over'}</span></div>
        <button className="statcard" onClick={() => navigate('/trials')}><span className="small strong trial-c">{soon.length ? `${soon.length} trial${soon.length > 1 ? 's end' : ' ends'} soon` : 'No trials ending soon'}</span><span className="small muted">Trials board</span></button>
        <button className="statcard" onClick={() => navigate('/allowance')}><span className="small strong acc-c">{pct != null ? `${pct}% of allowance` : 'Set an allowance'}</span><span className="small muted">Allowance</span></button>
      </div>

      <div className="split">
        <Seg label="View" value={mode} onChange={setMode} options={[['month', 'Month'], ['timeline', 'Timeline']]} />
        {mode === 'month' && <div className="inline"><button className="ibtn" onClick={() => go(-1)} aria-label="Previous month"><BackIcon /></button><button className="ibtn" onClick={() => go(1)} aria-label="Next month"><NextIcon /></button></div>}
      </div>

      {mode === 'month' ? (<>
        <div className="card">
          <div className="cal">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="dow">{d}</span>)}
            {Array.from({ length: offset }, (_, i) => <span key={'e' + i} />)}
            {Array.from({ length: days }, (_, i) => {
              const d = new Date(y, m, i + 1)
              const k = toISO(d)
              const es = byDay.get(i + 1) ?? []
              const cls = [k === toISO(now) && 'today', k === sel && 'sel', d < now && 'past'].filter(Boolean).join(' ')
              return (
                <button key={k} className={cls} onClick={() => setSel(k)} aria-label={`${fmtDay(d)}, ${es.length} event${es.length === 1 ? '' : 's'}`} aria-pressed={k === sel}>
                  {i + 1}<span className="dots">{es.slice(0, 3).map((e, j) => <i key={j} className={e.type === 'trial' ? 'tr' : ''} />)}</span>
                </button>
              )
            })}
          </div>
          <div className="legend"><span><i />Charge</span><span><i className="tr" />Trial ends</span></div>
        </div>
        <p className="label">{fmtDay(selDate)} · {selEvents.length} {selEvents.length === 1 ? 'event' : 'events'}</p>
        <div className="card tight">
          {selEvents.length ? selEvents.map((e, i) => <SubRow key={i} s={e.sub} right={e.type === 'trial' ? 'Trial ends' : relativeLabel(e.date, now)} />) : <p className="empty">Nothing on this day.</p>}
        </div>
      </>) : (
        <div className="card tight">
          {upcoming.length === 0 && <p className="empty">No upcoming charges. Add a subscription with the + tab.</p>}
          {upcoming.map((x, i) => (
            <div key={x.s.id}>
              {(i === 0 || bucket(upcoming[i - 1].d) !== bucket(x.d)) && <p className="tl-h">{bucket(x.d)}</p>}
              <SubRow s={x.s} right={inTrial(x.s, now) ? `Trial ends ${shortCountdown(x.d, now).toLowerCase()}` : shortCountdown(x.d, now)} />
            </div>
          ))}
        </div>
      )}
    </Screen>
  )
}
