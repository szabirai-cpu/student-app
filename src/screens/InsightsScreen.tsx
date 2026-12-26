import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Screen from '../components/Screen'
import HeaderIcons from '../components/HeaderIcons'
import { Seg } from '../components/ui'
import { ChevronIcon } from '../components/Icons'
import { useLoaded } from '../state/AppStore'
import { fmtMonth, fmtMonthYear, parseISO } from '../lib/dates'
import { isCounted, needsCheckin, studentOffer, studentSavings, totalMonthlyFull, totalMonthlyYours } from '../lib/subs'
import { byCategory, hikesThisYear, next12Months, savedThisYear, unused } from '../lib/insights'

export default function InsightsScreen() {
  const { state, now, ctx, money } = useLoaded()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'month' | 'year'>('month')
  const mult = mode === 'year' ? 12 : 1
  const subs = state.subs
  const mine = totalMonthlyYours(subs, ctx)
  const full = totalMonthlyFull(subs, ctx)
  const al = state.settings.allowance
  const { months, max, heaviest } = next12Months(subs, ctx)
  const cats = byCategory(subs, ctx)
  const cmax = Math.max(1, ...cats.map((c) => c[1]))
  const hikes = hikesThisYear(subs, ctx)
  const idle = unused(subs, now)
  const idleCost = idle.reduce((a, s) => a + (totalMonthlyYours([s], ctx)), 0)
  const goal = state.settings.goal
  const saved = savedThisYear(state, now)
  const gp = goal.target ? Math.min(100, Math.round((saved / goal.target) * 100)) : 0
  const toAnswer = needsCheckin(subs, now).length

  return (
    <Screen title="Insights" right={<HeaderIcons />}>
      <Seg value={mode} onChange={setMode} label="Period" options={[['month', 'Month'], ['year', 'Year']]} />
      <div className="hero">
        <p className="label">{mode === 'year' ? 'Per year' : fmtMonth(now)} · you pay</p>
        <p className="big hero-big">{money(mine * mult)}</p>
        <p className="small muted">{money(full * mult)} before splits · {subs.filter((s) => isCounted(s, now)).length} subscriptions</p>
        {al > 0 && (
          <div className="mt">
            <div className="split small"><span>{Math.round((mine / al) * 100)}% of your {money(al * mult)} allowance</span><span>{money(Math.max(0, al - mine) * mult)} left</span></div>
            <div className="meter on-hero"><i style={{ width: `${Math.min(100, (mine / al) * 100)}%` }} /></div>
          </div>
        )}
      </div>
      {toAnswer > 0 && (
        <button className="alert acc" onClick={() => navigate('/checkin')}><div className="grow"><b>Monthly check-in</b><p className="small">{toAnswer} subscription{toAnswer > 1 ? 's' : ''} to answer for {fmtMonth(now)}. Takes 20 seconds.</p></div><ChevronIcon /></button>
      )}
      <div className="card stack">
        <p className="label">Next 12 months</p>
        <p className="small">Heaviest: <b>{fmtMonth(heaviest.date)}</b>, {money(heaviest.value)}</p>
        <div className="bars" role="img" aria-label={`Your share per month for the next 12 months. Heaviest is ${fmtMonth(heaviest.date)} at ${money(heaviest.value)}.`}>
          {months.map((m) => (
            <div key={m.date.toISOString()} className={m === heaviest ? 'b hi' : 'b'} title={`${fmtMonthYear(m.date)}: ${money(m.value)}`}>
              <i style={{ height: `${Math.max(3, (m.value / max) * 100)}%` }} /><span>{m.date.toLocaleDateString('en-US', { month: 'narrow' })}</span>
            </div>
          ))}
        </div>
        <p className="small muted">Your share after splits. Trials not counted.</p>
      </div>
      <div className="card stack">
        <p className="label">Where it goes</p>
        {cats.map(([c, v]) => (
          <div key={c}><div className="split small"><span>{c}</span><b className="num">{money(v * mult)}</b></div><div className="meter"><i style={{ width: `${(v / cmax) * 100}%` }} /></div></div>
        ))}
        {cats.length === 0 && <p className="muted small">No paid subscriptions yet.</p>}
      </div>
      <button className="card stack btn-card" onClick={() => navigate('/worth')}>
        <span className="split"><span className="label">Worth it?</span><ChevronIcon /></span>
        {idle.length ? (<><span><b>{idle.length} sub{idle.length > 1 ? 's' : ''} barely used</b> · {money(idleCost * mult)}{mode === 'year' ? '/yr' : '/mo'}</span><span className="small muted">{idle.map((s) => s.name).join(', ')}</span></>)
          : <span className="small muted">Answer the monthly check-in to see which subscriptions earn their price.</span>}
      </button>
      <div className="card tight">
        <div className="split pad-top"><span className="label">Price hikes this year</span><b className="num danger">+{money(hikes.perMonth)}/mo</b></div>
        {hikes.list.map(({ sub, change }, i) => (
          <div key={i} className="row"><div className="grow"><div className="t">{sub.name}</div><div className="s">{fmtMonth(parseISO(change.date))} · {money(change.from, sub.cur)} → {money(change.to, sub.cur)}</div></div><div className={change.to > change.from ? 'r amt num danger' : 'r amt num good-c'}>{change.to > change.from ? '+' : '−'}{money(Math.abs(change.to - change.from), sub.cur)}</div></div>
        ))}
        {hikes.list.length === 0 && <p className="empty small">No price changes this year.</p>}
      </div>
      <button className="card stack btn-card" onClick={() => navigate('/goal')}>
        <span className="split"><span className="label">Savings goal</span><ChevronIcon /></span>
        <span className="split"><b>{goal.name || 'Set a goal'}</b><span className="num small">{money(saved)}{goal.target ? ` of ${money(goal.target)}` : ''}</span></span>
        <span className="meter"><i className="good" style={{ width: `${gp}%` }} /></span>
        <span className="small muted">Money you kept by cancelling trials in time, switching to student plans and pausing over breaks.</span>
      </button>
      <div className="grid2">
        <button className="statcard" onClick={() => navigate('/student')}><b>Save {money(studentSavings(subs, ctx))} a year</b><span className="small muted">{subs.filter((s) => studentOffer(s, ctx)).length} of your subs have student plans</span></button>
        <button className="statcard" onClick={() => navigate('/wrapped')}><b>Your {now.getFullYear()} Wrapped</b><span className="small muted">{now.getMonth() === 11 ? 'Ready to open' : 'Unlocks Dec 1 · see a preview'}</span></button>
        <button className="statcard" onClick={() => navigate('/audit')}><b>Run a sub audit</b><span className="small muted">Keep, pause or cancel, one by one</span></button>
        <button className="statcard" onClick={() => navigate('/summary')}><b>Share a summary</b><span className="small muted">For parents or whoever pays</span></button>
      </div>
    </Screen>
  )
}
