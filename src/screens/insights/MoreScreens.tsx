// Savings goal, Wrapped, sub audit and the shareable summary.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar, Row, Sheet, Tag, Toggle } from '../../components/ui'
import { useLoaded } from '../../state/AppStore'
import { fmtShort, parseISO } from '../../lib/dates'
import { isCounted, monthlyYours, studentOffer, totalMonthlyYours, totalSpent, usageVerdict } from '../../lib/subs'
import { savedThisYear, summaryText, wrapped } from '../../lib/insights'
import { copyText } from '../../lib/clipboard'

const num = (v: string) => { const n = parseFloat(v.replace(/,/g, '')); return Number.isNaN(n) || n < 0 ? 0 : n }

export function GoalScreen() {
  const { state, now, money, updateSettings } = useLoaded()
  const g = state.settings.goal
  const saved = savedThisYear(state, now)
  const pct = g.target ? Math.min(100, Math.round((saved / g.target) * 100)) : 0
  return (
    <Sheet title="Savings goal">
      <div className="card stack">
        <p className="big good-c">{money(saved)}</p>
        <p className="small muted">kept this year{g.target ? ` · ${pct}% of ${money(g.target)}` : ''}</p>
        {g.target > 0 && <div className="meter"><i className="good" style={{ width: `${pct}%` }} /></div>}
      </div>
      <div className="grid2">
        <label className="field"><span>Saving for</span><input id="g-name" className="inp" defaultValue={g.name} placeholder="Laptop fund" onBlur={(e) => updateSettings({ goal: { ...g, name: e.target.value.trim() } })} /></label>
        <label className="field"><span>Target ({state.settings.cur})</span><input id="g-target" className="inp" inputMode="decimal" defaultValue={g.target || ''} onBlur={(e) => updateSettings({ goal: { ...g, target: num(e.target.value) } })} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} /></label>
      </div>
      <p className="label">Where it came from</p>
      <div className="card tight">
        {[...state.savings].reverse().map((x, i) => <div key={i} className="row"><div className="grow"><div className="t small">{x.why}</div><div className="s">{fmtShort(parseISO(x.date))}</div></div><div className="r amt good-c">+{money(x.amt)}</div></div>)}
        {state.savings.length === 0 && <p className="empty small">Cancel a trial in time, switch to a student plan or save a break plan to start.</p>}
      </div>
    </Sheet>
  )
}

export function WrappedScreen() {
  const { state, ctx, money, showToast } = useLoaded()
  const navigate = useNavigate()
  const w = wrapped(state, ctx)
  const text = `My ${w.year} in subscriptions: ${money(w.total)} on ${w.count} subs. Top: ${w.top?.sub.name ?? '—'}. Trials beaten: ${w.trialsBeaten}. Splitting saved ${money(w.splitSaved)}. Tracked with Subwise.`
  return (
    <Sheet title={w.preview ? 'Wrapped preview' : `Your ${w.year} Wrapped`}>
      <div className="wrap-card">
        <p className="label">Your {w.year} · {fmtShort(w.from).split(' ')[0]} – {ctx.today.toLocaleDateString('en-US', { month: 'short' })}</p>
        <h1 className="wrap-h">You paid {money(w.total)} for {w.count} subscriptions.</h1>
        <div className="grid2">
          <div className="cell"><p className="label">Top subscription</p><p className="big">{w.top ? money(w.top.yours) : '—'}</p><p className="small">{w.top?.sub.name}</p></div>
          <div className="cell"><p className="label">Trials beaten</p><p className="big">{w.trialsBeaten}</p><p className="small">cancelled in time</p></div>
          <div className="cell"><p className="label">Splitting saved</p><p className="big">{money(w.splitSaved)}</p><p className="small">on {w.sharedCount} shared subs</p></div>
          <div className="cell"><p className="label">Price hikes cost</p><p className="big">+{money(w.hikeCost)}</p><p className="small">{w.hikeNames.join(', ') || 'none'}</p></div>
        </div>
      </div>
      {w.preview && <p className="small muted center">The full Wrapped unlocks on Dec 1. These are your numbers so far.</p>}
      <button className="btn pri block" onClick={async () => { const ok = await copyText(text); showToast(ok ? 'Copied for your story' : 'Couldn’t copy') }}>Copy for your story</button>
      <div className="card tight"><Row title="Set a goal for next year" sub="Track money you keep in Insights" onClick={() => navigate('/goal')} chevron /></div>
    </Sheet>
  )
}

export function AuditScreen() {
  const { state, now, ctx, money } = useLoaded()
  const navigate = useNavigate()
  const [list] = useState(() => state.subs.filter((s) => isCounted(s, now)).map((s) => s.id))
  const [i, setI] = useState(0)
  const s = state.subs.find((x) => x.id === list[i])
  if (i >= list.length || !s) {
    return (
      <Sheet title="Audit done">
        <div className="card empty"><h2>All {list.length} reviewed</h2><p className="small mt">You pay {money(totalMonthlyYours(state.subs, ctx))} a month now.</p></div>
        <button className="btn pri block" onClick={() => navigate(-1)}>Done</button>
      </Sheet>
    )
  }
  const u = usageVerdict(s)
  const st = studentOffer(s, ctx)
  return (
    <Sheet title={`Sub audit · ${i + 1} of ${list.length}`}>
      <div className="progress" aria-hidden="true">{list.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
      <div className="card stack center">
        <span className="center-av"><Avatar name={s.name} size={64} /></span>
        <h2>{s.name}</h2>
        <p className="big">{money(monthlyYours(s, ctx) * 12)}<span className="small muted"> a year</span></p>
        <p className="small muted">{money(totalSpent(s, ctx))} spent so far</p>
        <div className="tags center-tags">{u && <Tag kind={u.level === 'neutral' ? 'neutral' : u.level}>{u.text}</Tag>}{st && <Tag kind="acc">Student plan saves {money(st.save)}/yr</Tag>}</div>
      </div>
      <button className="btn pri block" onClick={() => setI(i + 1)}>Keep it</button>
      <div className="grid2">
        <button className="btn" onClick={() => { setI(i + 1); navigate(`/break?sub=${s.id}`) }}>Pause over break</button>
        <button className="btn danger" onClick={() => { setI(i + 1); navigate(`/sub/${s.id}/cancel`) }}>Cancel it</button>
      </div>
      {st && <button className="btn soft block" onClick={() => navigate('/student')}>Switch to student price</button>}
    </Sheet>
  )
}

export function SummaryScreen() {
  const { state, ctx, money, showToast } = useLoaded()
  const [hideNames, setHideNames] = useState(false)
  let t = summaryText(state, ctx, (v) => money(v))
  if (hideNames) t = t.split('\n').filter((l) => !l.startsWith('• ')).join('\n')
  return (
    <Sheet title="Share a summary">
      <p className="muted">A read-only summary for parents or whoever helps pay. No account needed on their side.</p>
      <div className="card tight"><Row title="Totals only" sub="Leave out each subscription’s name" right={<Toggle on={hideNames} onChange={setHideNames} label="Totals only" />} /></div>
      <textarea id="sum-text" className="inp" rows={12} readOnly value={t} />
      <button className="btn pri block" onClick={async () => { const ok = await copyText(t); showToast(ok ? 'Summary copied' : 'Couldn’t copy', ok ? undefined : 'Select the text and copy it yourself') }}>Copy summary</button>
    </Sheet>
  )
}
