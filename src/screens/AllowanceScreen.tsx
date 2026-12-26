import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Seg, Sheet } from '../components/ui'
import { ChevronIcon } from '../components/Icons'
import { useLoaded } from '../state/AppStore'
import { fmtMonth, fmtShort } from '../lib/dates'
import { studentSavings } from '../lib/subs'
import { allowanceSummary } from '../lib/actions'

export default function AllowanceScreen() {
  const { state, ctx, now, money, updateSettings } = useLoaded()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'month' | 'semester'>('month')
  const st = state.settings
  const mult = mode === 'semester' ? 4 : 1
  const al = st.allowance
  const { mine, list, spike } = allowanceSummary(state, ctx)
  const stMonthly = studentSavings(state.subs, ctx) / 12
  const pct = al ? Math.round((mine / al) * 100) : 0
  const num = (v: string) => { const n = parseFloat(v.replace(/,/g, '')); return Number.isNaN(n) || n < 0 ? 0 : n }

  return (
    <Sheet title="Allowance">
      <Seg value={mode} onChange={setMode} label="Period" options={[['month', 'Per month'], ['semester', 'Per semester']]} />
      <div className="card">
        <p className="label">{mode === 'semester' ? 'This semester (4 months)' : `${fmtMonth(now)} · subscriptions`}</p>
        {al ? (<>
          <p className="big">{money(mine * mult)} <span className="small muted">of {money(al * mult)}</span></p>
          <div className="meter" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Share of allowance"><i style={{ width: `${Math.min(100, pct)}%` }} className={st.cap && pct > st.cap ? 'over' : ''} /></div>
          <p className="small muted">{pct}% of your allowance · {money(Math.max(0, al - mine) * mult)} left for everything else</p>
        </>) : <p className="muted">Set a monthly allowance to see your subscriptions as a share of it.</p>}
      </div>
      <div className="card stack">
        <div className="grid2">
          <label className="field"><span>Allowance a month ({st.cur})</span><input id="al-amt" className="inp" inputMode="decimal" defaultValue={al || ''} onBlur={(e) => updateSettings({ allowance: num(e.target.value) })} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} /></label>
          <label className="field"><span>Warn me above (%)</span><input id="al-cap" className="inp" inputMode="numeric" defaultValue={st.cap || ''} onBlur={(e) => updateSettings({ cap: Math.min(100, num(e.target.value)) })} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} /></label>
        </div>
        <p className="small muted">When a new subscription would push you over the cap, the add form warns you.</p>
      </div>
      {al > 0 && (<>
        <p className="label">Each one’s share</p>
        <div className="card tight">
          {list.map(({ sub, value }) => (
            <div key={sub.id} className="row"><div className="grow t">{sub.name}{sub.split ? ' · your share' : ''}</div><div className="r num small">{money(value * mult)} · {((value / al) * 100).toFixed(1)}%</div></div>
          ))}
        </div>
        {spike.value > mine * 1.25 && (
          <div className="alert trial"><div className="grow"><b>{fmtMonth(spike.date)} jumps to {Math.round((spike.value / al) * 100)}%</b>
            <p className="small">{spike.yearly ? `${spike.yearly.sub.name}’s yearly ${money(spike.yearly.sub.price, spike.yearly.sub.cur)} renews ${fmtShort(spike.yearly.date)}.` : 'Several charges land that month.'}</p></div></div>
        )}
        {stMonthly > 0 && (
          <button className="alert good" onClick={() => navigate('/student')}><div className="grow"><b>Get it down to {Math.round(((mine - stMonthly) / al) * 100)}%</b><p className="small">Student plans save {money(stMonthly)} a month.</p></div><ChevronIcon /></button>
        )}
      </>)}
    </Sheet>
  )
}
