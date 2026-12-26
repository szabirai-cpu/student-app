import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Chip, Sheet } from '../components/ui'
import { useLoaded } from '../state/AppStore'
import { addDays, fmtDay, fmtShort, parseISO, toISO } from '../lib/dates'
import { breakRows, breakSavings, breakWindow, defaultPick, removeBreakPlan, saveBreakPlan } from '../lib/actions'

const LABELS = ['Winter break', 'Summer break', 'Exam period', 'Eid / holidays']

export default function BreakScreen() {
  const { state, now, ctx, money, update, showToast } = useLoaded()
  const [params] = useSearchParams()
  const st = state.settings
  const [label, setLabel] = useState('Winter break')
  const [end, setEnd] = useState(st.termEnd || toISO(addDays(now, 48)))
  const [start, setStart] = useState(st.termStart || toISO(addDays(now, 86)))
  const [overrides, setOverrides] = useState<Record<string, boolean>>(() => { const id = params.get('sub'); return id ? { [id]: true } : {} })
  const exam = label === 'Exam period'

  const w = breakWindow(end, start)
  const rows = useMemo(() => (w.valid ? breakRows(state.subs, w.from, w.to, now) : []), [state.subs, w.valid, w.from.getTime(), w.to.getTime(), now.getTime()]) // eslint-disable-line react-hooks/exhaustive-deps
  const picked = new Set(rows.filter((r) => overrides[r.sub.id] ?? defaultPick(r.sub)).map((r) => r.sub.id))
  const { chosen, skips, saved } = breakSavings(rows, picked, ctx)

  const save = async () => {
    await update((x) => saveBreakPlan(x, label, end, start, picked, ctx))
    showToast('Break plan saved', `Saves ${money(saved)} · reminders set`)
    setOverrides({})
  }

  return (
    <Sheet title="Break planner">
      <div className="chips">{LABELS.map((l) => <Chip key={l} on={label === l} onClick={() => setLabel(l)}>{l}</Chip>)}</div>
      <div className="card stack">
        <b>{exam ? 'Exam dates' : 'Your term dates'}</b>
        <p className="small muted">{exam ? 'Pause distractions while you study.' : 'Set them once. We reuse them every term.'}</p>
        <div className="grid2">
          <label className="field"><span>{exam ? 'Exams start after' : 'This term ends'}</span><input id="brk-end" type="date" className="inp" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
          <label className="field"><span>{exam ? 'Exams end before' : 'Next term starts'}</span><input id="brk-start" type="date" className="inp" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        </div>
        <p className="small">{w.valid ? <>{label}: <b>{fmtShort(w.from)} – {fmtShort(w.to)}</b> · {w.weeks} week{w.weeks === 1 ? '' : 's'}</> : <span className="danger">The second date should be after the first.</span>}</p>
      </div>
      <p className="label">Pause over the break</p>
      <p className="small muted">We remind you to cancel, then to come back.</p>
      <div className="card tight">
        {rows.map((r) => {
          const on = r.pausable && picked.has(r.sub.id)
          return (
            <button key={r.sub.id} className="row" disabled={!r.pausable} aria-pressed={on} onClick={() => setOverrides((o) => ({ ...o, [r.sub.id]: !on }))}>
              <span className={on ? 'check on' : 'check'} aria-hidden="true">{on ? '✓' : ''}</span>
              <div className="grow"><div className="t">{r.sub.name}</div><div className="s">{r.pausable ? `${money(r.sub.price, r.sub.cur)} · ${r.charges.map(fmtShort).join(' and ')}` : `Shared with ${state.groups.find((g) => g.id === r.sub.split?.group)?.name ?? 'friends'} · can’t pause`}</div></div>
            </button>
          )
        })}
        {rows.length === 0 && <p className="empty small">No charges fall inside these dates.</p>}
      </div>
      <div className="grid2">
        <div className="statcard"><span className="label">Skips</span><span className="big">{skips}</span><span className="small muted">charges</span></div>
        <div className="statcard"><span className="label">Saved</span><span className="big good-c">{money(saved)}</span><span className="small muted">You keep each app until its paid month runs out.</span></div>
      </div>
      {chosen.length > 0 && w.valid && (
        <div className="card small stack">
          <p>{fmtDay(parseISO(end))} · reminder to cancel {chosen.map((r) => r.sub.name).join(', ')}</p>
          <p>{fmtDay(w.to)} · reminder to turn them back on</p>
        </div>
      )}
      <button className="btn pri block" onClick={save} disabled={!chosen.length || !w.valid}>Save plan</button>
      {state.breakPlans.length > 0 && (<>
        <p className="label">Saved plans</p>
        <div className="card tight">
          {state.breakPlans.map((p, i) => (
            <div key={i} className="row">
              <div className="grow"><div className="t">{p.label} · {fmtShort(parseISO(p.from))} – {fmtShort(parseISO(p.to))}</div><div className="s">{p.names.join(', ')} · saves {money(p.saved)}</div></div>
              <button className="btn sm danger" onClick={async () => { await update((x) => removeBreakPlan(x, i)); showToast('Plan removed', 'Those charges are back on the calendar') }}>Remove</button>
            </div>
          ))}
        </div>
      </>)}
    </Sheet>
  )
}
