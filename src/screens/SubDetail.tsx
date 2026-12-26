import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Avatar, Sheet, Tag } from '../components/ui'
import { SubTags } from '../components/SubRow'
import { ChevronIcon, PenIcon } from '../components/Icons'
import { useLoaded } from '../state/AppStore'
import { fmtDay, fmtMonthYear, parseISO, relativeLabel } from '../lib/dates'
import { convert } from '../lib/money'
import { remText } from '../lib/format'
import { inTrial, isActive, nextCharge, personAmount, studentOffer, totalSpent, usageVerdict } from '../lib/subs'

export default function SubDetail() {
  const { id } = useParams()
  const { state, now, ctx, money, deleteSub, update, showToast } = useLoaded()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const s = state.subs.find((x) => x.id === id)
  if (!s) return <Sheet title="Not found"><p className="empty">This subscription was deleted.</p></Sheet>
  const n = nextCharge(s, now)
  const tr = inTrial(s, now)
  const st = studentOffer(s, ctx)
  const u = usageVerdict(s)
  const hist = [...(s.history ?? [])].sort((a, b) => b.date.localeCompare(a.date))
  const main = state.settings.cur

  return (
    <Sheet title="" right={<button className="ibtn" onClick={() => navigate(`/sub/${s.id}/edit`)} aria-label="Edit"><PenIcon /></button>}>
      <div className="inline center-y"><Avatar name={s.name} size={54} /><div><h2>{s.name}</h2><p className="small muted">{[s.plan, s.cat].filter(Boolean).join(' · ')}</p></div></div>
      <div className="card">
        <p className="big">{money(s.price, s.cur)}</p>
        <p className="small muted">{s.cycle === 'year' ? 'per year' : s.cycle === 'week' ? 'per week' : 'per month'}{s.cur !== main ? ` · ≈ ${money(convert(s.price, s.cur, main))}` : ''}{s.split ? ` · you pay ${money(personAmount(s, 'You'), s.cur)}` : ''}</p>
        <SubTags s={s} />
        <div className="split divider"><span>{tr ? `Trial ends ${fmtDay(parseISO(s.trial!.ends))}` : n ? `Next charge ${fmtDay(n)}` : 'No upcoming charge'}</span><b>{tr ? relativeLabel(parseISO(s.trial!.ends), now) : n ? relativeLabel(n, now) : ''}</b></div>
      </div>
      {st && <button className="alert acc" onClick={() => navigate('/student')}><div className="grow"><b>Student plan: {st.price === 0 ? 'free' : `${money(st.price, 'USD')}/mo`}</b><p className="small">Save {money(st.save)} a year · see how to switch</p></div><ChevronIcon /></button>}
      {s.onStudent && <div className="alert good"><div className="grow"><b>On the student price</b><p className="small">Re-verify by {s.reverify ? fmtDay(parseISO(s.reverify)) : 'next year'}. Full price is {money(s.fullPrice ?? 0, s.cur)}.</p></div></div>}
      <div className="card tight">
        <div className="row"><span className="grow">Repeats</span><span>{s.cycle === 'year' ? 'Every year' : s.cycle === 'week' ? 'Every week' : 'Every month'}</span></div>
        <div className="row"><span className="grow">Started</span><span>{s.startedAt ? fmtMonthYear(parseISO(s.startedAt)) : '—'}</span></div>
        <div className="row"><span className="grow">Paid with</span><span>{s.pay || '—'}</span></div>
        <div className="row"><span className="grow">Reminders</span><span>{remText(s.reminders ?? state.settings.rem)}</span></div>
        <div className="row"><span className="grow">Cancel by</span><span>{s.trial ? fmtDay(parseISO(s.trial.cancelBy)) : s.cancelBy ? fmtDay(parseISO(s.cancelBy)) : <button className="link" onClick={() => navigate(`/sub/${s.id}/edit`)}>Set a date</button>}</span></div>
        <div className="row"><div className="grow"><b>Spent so far</b><div className="s">your share since {s.startedAt ? fmtMonthYear(parseISO(s.startedAt)) : 'start'}</div></div><span className="amt">{money(totalSpent(s, ctx))}</span></div>
        {u && <div className="row"><span className="grow">Usage</span><Tag kind={u.level}>{u.text}</Tag></div>}
        {s.notes && <div className="row"><span className="grow small">{s.notes}</span></div>}
      </div>
      {hist.length > 0 && (<>
        <p className="label">Price history</p>
        <div className="card tight">
          {hist.map((h) => <div className="row" key={h.date + h.to}><span className="grow">{fmtMonthYear(parseISO(h.date))} · went {h.to > h.from ? 'up' : 'down'}</span><span className="num">{money(h.from, s.cur)} → {money(h.to, s.cur)}</span></div>)}
        </div>
      </>)}
      {isActive(s) ? (<>
        <button className="btn pri block" onClick={() => navigate(`/sub/${s.id}/cancel`)}>How to cancel</button>
        <div className="grid2">
          <button className="btn" onClick={() => navigate(`/break?sub=${s.id}`)}>Pause over break</button>
          <button className="btn" onClick={() => navigate(`/sub/${s.id}/split`)}>{s.split ? 'Split details' : 'Split it'}</button>
        </div>
      </>) : (
        <button className="btn soft block" onClick={() => update((x) => ({ ...x, subs: x.subs.map((y) => (y.id === s.id ? { ...y, status: 'active', endedAt: null, trial: null } : y)) }))}>Subscribed again</button>
      )}
      {!confirm ? <button className="btn danger block" onClick={() => setConfirm(true)}>Delete</button> : (
        <div className="card stack" role="alertdialog" aria-label="Confirm delete">
          <p><b>Delete {s.name}?</b></p>
          <p className="small muted">It disappears from your calendar, totals and history. If you cancelled it, use “I cancelled it” in the cancel guide instead so your savings count.</p>
          <div className="grid2"><button className="btn" onClick={() => setConfirm(false)}>Keep it</button><button className="btn pri danger-bg" onClick={async () => { await deleteSub(s.id); showToast('Deleted'); navigate(-1) }}>Delete</button></div>
        </div>
      )}
    </Sheet>
  )
}
