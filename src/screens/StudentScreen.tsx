import { Avatar, Row, Sheet, Tag, Toggle } from '../components/ui'
import { useLoaded } from '../state/AppStore'
import { STUDENT_DEALS } from '../lib/catalog'
import { fmtDay, fmtMonthYear, parseISO } from '../lib/dates'
import { studentOffer, studentSavings } from '../lib/subs'
import { graduationIncrease, switchToStudent } from '../lib/actions'

export default function StudentScreen() {
  const { state, ctx, money, update, updateSettings, showToast } = useLoaded()
  const st = state.settings
  const candidates = state.subs.filter((s) => studentOffer(s, ctx))
  const on = state.subs.filter((s) => s.onStudent && s.status !== 'cancelled')
  const total = studentSavings(state.subs, ctx)

  const switchIt = async (id: string) => {
    let save = 0
    await update((x) => { const r = switchToStudent(x, id, ctx); save = r.save; return r.state })
    showToast('Student price saved', `Saves ${money(save)} a year`)
  }

  return (
    <Sheet title="Student plans">
      <div className="hero">
        <p className="label">You could save</p>
        <p className="big">{money(total)} a year</p>
        <p className="small muted">{candidates.length} of your subscriptions {candidates.length === 1 ? 'has' : 'have'} a student price</p>
      </div>
      <p className="label">Your subscriptions</p>
      {candidates.map((s) => {
        const o = studentOffer(s, ctx)!
        return (
          <div key={s.id} className="card stack">
            <div className="split">
              <div className="row flat"><Avatar name={s.name} /><div className="grow"><b>{s.name}</b><div className="small muted">{money(s.price, s.cur)} → {o.price === 0 ? 'Free' : `${money(o.price, 'USD')}/mo`}</div></div></div>
              <Tag kind="good">Save {money(o.save)}/yr</Tag>
            </div>
            {o.how && <p className="small muted">{o.how}</p>}
            <button className="btn soft block" onClick={() => switchIt(s.id)}>I switched to the student price</button>
          </div>
        )
      })}
      {candidates.length === 0 && <div className="card empty small">No student deals for your current subscriptions.</div>}
      {on.map((s) => (
        <div key={s.id} className="card split">
          <div><b>{s.name}</b><p className="small muted">Already on it · re-verify by {s.reverify ? fmtMonthYear(parseISO(s.reverify)) : 'next year'}</p></div>
          <Tag kind="good">✓</Tag>
        </div>
      ))}
      <div className="card tight">
        <Row title="Remind me to re-verify" sub="2 weeks before a student price needs a new check" right={<Toggle on={st.reverifyRemind} onChange={(v) => updateSettings({ reverifyRemind: v })} label="Remind me to re-verify" />} />
      </div>
      <div className="card stack">
        <p className="label">Graduating soon?</p>
        <label className="field"><span>Graduation date</span><input id="st-grad" type="date" className="inp" value={st.grad} onChange={(e) => updateSettings({ grad: e.target.value })} /></label>
        {st.grad ? (<>
          <p className="small">After {fmtDay(parseISO(st.grad))}, your student prices end. That adds about <b>{money(graduationIncrease(state.subs, ctx))}/mo</b>.</p>
          {on.map((s) => <p key={s.id} className="small muted">{s.name}: {money(s.price, s.cur)} → {money(s.fullPrice ?? s.price, s.cur)}</p>)}
          <p className="small muted">You’ll get a reminder a month before so you can decide what to keep.</p>
        </>) : <p className="small muted">Add it to see what goes up when student pricing ends.</p>}
      </div>
      <p className="label">More student deals</p>
      <div className="card tight">{STUDENT_DEALS.map((d) => <Row key={d.n} title={<span className="row flat"><Avatar name={d.n} color={d.col} /><span>{d.n}<span className="s block">{d.d}</span></span></span>} />)}</div>
      <p className="small muted">Deals depend on your country. Prices are shown in {st.cur}, your main currency.</p>
    </Sheet>
  )
}
