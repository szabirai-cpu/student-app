// The four setup steps from the wireframes: money, what you pay for, renewal dates, reminder check.
import { askPermission } from '../lib/notify'
import { useState } from 'react'
import { Avatar, Chip, Toggle } from '../components/ui'
import { BackIcon } from '../components/Icons'
import { useApp } from '../state/AppStore'
import { BRAND_FIXES, CATALOG, catalogFor } from '../lib/catalog'
import { addDays, toISO, today } from '../lib/dates'
import { CURRENCIES, CURRENCY_NAME, SYMBOL, formatMoney, type Currency } from '../lib/money'
import type { OnboardingAnswers } from '../lib/state'

const GROUPS = ['All', 'Streaming', 'Music', 'AI', 'Study', 'Storage', 'Local', 'Bills']
type Checks = OnboardingAnswers['checks']

export function ReminderChips({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const [custom, setCustom] = useState('')
  const toggle = (d: number) => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d])
  const extra = value.filter((x) => ![7, 3, 1, 0].includes(x))
  return (
    <div className="field">
      <span>Remind me</span>
      <div className="chips">
        {([[7, '7 days before'], [3, '3 days before'], [1, '1 day before'], [0, 'Day of']] as const).map(([d, l]) => <Chip key={d} on={value.includes(d)} onClick={() => toggle(d)}>{l}</Chip>)}
        {extra.map((d) => <Chip key={d} on onClick={() => toggle(d)}>{d} days before ✕</Chip>)}
      </div>
      <div className="inline">
        <input id="rem-custom" className="inp" inputMode="numeric" placeholder="Custom: days before" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Custom reminder, days before" />
        <button type="button" className="btn" onClick={() => { const n = parseInt(custom, 10); if (n > 0 && n <= 60 && !value.includes(n)) onChange([...value, n]); setCustom('') }}>Add</button>
      </div>
    </div>
  )
}

export function CheckRow({ title, sub, ok, onFix, fixLabel = 'Allow' }: { title: string; sub?: string; ok: boolean; onFix: () => void; fixLabel?: string }) {
  return (
    <div className="row">
      <div className="grow"><div className="t">{title}</div>{sub && <div className="s">{sub}</div>}</div>
      {ok ? <span className="tag good">Allowed</span> : <button type="button" className="btn sm pri" onClick={onFix}>{fixLabel}</button>}
    </div>
  )
}

export function BrandFix({ brand, onBrand, onDone }: { brand: string; onBrand: (b: string) => void; onDone: () => void }) {
  return (
    <div className="card stack">
      <p className="label">Fix for your phone</p>
      <select id="brand" className="inp" value={brand} onChange={(e) => onBrand(e.target.value)} aria-label="Phone brand">
        {Object.keys(BRAND_FIXES).map((b) => <option key={b}>{b}</option>)}
      </select>
      <ol className="steps">{BRAND_FIXES[brand].map((s) => <li key={s}>{s}</li>)}</ol>
      <button type="button" className="btn sm soft" onClick={onDone}>I’ve done this</button>
    </div>
  )
}

export default function Onboarding({ onCancel }: { onCancel: () => void }) {
  const { startFresh, showToast } = useApp()
  const now = today()
  const [step, setStep] = useState(1)
  const [cur, setCur] = useState<Currency>('USD')
  const [allowance, setAllowance] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [group, setGroup] = useState('All')
  const [q, setQ] = useState('')
  const [rows, setRows] = useState<OnboardingAnswers['rows']>({})
  const [checks, setChecks] = useState<Checks>({ notif: false, alarms: false, battery: false })
  const [rem, setRem] = useState([3, 0])
  const [time, setTime] = useState('09:00')
  const [digest, setDigest] = useState(true)
  const [brand, setBrand] = useState('Samsung')

  const next = () => {
    if (step === 2) {
      // Spread suggested renewal dates over the coming weeks; the user corrects them in step 3.
      const r = { ...rows }
      picked.forEach((n, i) => { r[n] ??= { date: toISO(addDays(now, 3 + i * 4)), trial: false } })
      setRows(r)
    }
    setStep(step + 1)
    window.scrollTo(0, 0)
  }
  const finish = async () => {
    await startFresh({ cur, allowance: parseFloat(allowance) || 0, picked, rows, rem, time, digest, checks, brand })
    showToast('You’re set up', picked.length ? `${picked.length} subscriptions on your calendar` : 'Add your first subscription with +')
  }
  const fix = (k: keyof Checks) => setChecks({ ...checks, [k]: true })
  const list = CATALOG.filter((c) => (group === 'All' || c.g === group) && (!q || c.n.toLowerCase().includes(q.toLowerCase())))

  return (
    <section className="stack onb">
      <header className="top bar">
        <button className="ibtn" onClick={() => (step > 1 ? setStep(step - 1) : onCancel())} aria-label="Back"><BackIcon /></button>
        <div className="progress" aria-hidden="true">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
        <span className="small muted">{step} of 4</span>
      </header>

      {step === 1 && (<>
        <h1>Your money</h1>
        <p className="muted">Totals show in this currency. You can change it later.</p>
        <div className="chips" role="radiogroup" aria-label="Currency">
          {CURRENCIES.map((c) => <button key={c} type="button" role="radio" aria-checked={cur === c} className={cur === c ? 'chip on' : 'chip'} onClick={() => setCur(c)}>{c}</button>)}
        </div>
        <p className="small muted">{CURRENCY_NAME[cur]}. Subs billed in other currencies are converted.</p>
        <label className="field"><span>Monthly allowance (optional)</span>
          <input id="onb-allow" className="inp" inputMode="decimal" placeholder={`${SYMBOL[cur]} per month`} value={allowance} onChange={(e) => setAllowance(e.target.value)} />
        </label>
        <p className="small muted">Shows your subs as a share of it. It never leaves your phone.</p>
        <button className="btn pri block" onClick={next}>Continue</button>
        <button className="link" onClick={() => { setAllowance(''); next() }}>Skip allowance</button>
      </>)}

      {step === 2 && (<>
        <h1>What do you pay for?</h1>
        <p className="muted">Tap everything you subscribe to. Prices come prefilled.</p>
        <input id="onb-q" className="inp" placeholder="Search services" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search services" />
        <div className="chips">{GROUPS.map((g) => <Chip key={g} on={group === g} onClick={() => setGroup(g)}>{g}</Chip>)}</div>
        <div className="grid3">
          {list.map((c) => {
            const on = picked.includes(c.n)
            return (
              <button key={c.n} type="button" className={on ? 'pick on' : 'pick'} aria-pressed={on} onClick={() => setPicked(on ? picked.filter((x) => x !== c.n) : [...picked, c.n])}>
                {on && <span className="chk" aria-hidden="true">✓</span>}
                <Avatar name={c.n} color={c.col} />
                <span className="nm">{c.n}</span>
                {c.st != null ? <span className="tag acc">{c.st === 0 ? 'Student: free' : 'Student price'}</span> : <span className="small muted">{formatMoney(c.p, c.cur ?? 'USD')}{c.cy === 'year' ? '/yr' : '/mo'}</span>}
              </button>
            )
          })}
        </div>
        {list.length === 0 && <p className="muted">Nothing matches. You can add it by hand later.</p>}
        <button className="btn pri block" disabled={!picked.length} onClick={next}>Next · {picked.length} selected</button>
        <button className="link" onClick={next}>Skip, I’ll add them later</button>
      </>)}

      {step === 3 && (<>
        <h1>When do they renew?</h1>
        <p className="muted">Fix anything that’s off. Tick “Free trial” for trials; the date is when the trial ends.</p>
        <div className="card tight">
          {picked.map((n) => {
            const c = catalogFor(n)!
            const r = rows[n]
            return (
              <div className="row wrap" key={n}>
                <Avatar name={n} color={c.col} />
                <div className="grow"><div className="t">{n}</div><div className="s">{formatMoney(c.p, c.cur ?? 'USD')}{c.cy === 'year' ? '/yr' : '/mo'}</div></div>
                <input type="date" className="inp date" value={r.date} aria-label={`Renewal date for ${n}`} onChange={(e) => setRows({ ...rows, [n]: { ...r, date: e.target.value } })} />
                <Chip on={r.trial} onClick={() => setRows({ ...rows, [n]: { ...r, trial: !r.trial } })}>{r.trial ? '✓ Free trial' : 'Free trial?'}</Chip>
              </div>
            )
          })}
          {picked.length === 0 && <p className="empty">No services picked. You can add them after setup.</p>}
        </div>
        <button className="btn pri block" onClick={next}>Next</button>
      </>)}

      {step === 4 && (<>
        <h1>Make sure reminders arrive</h1>
        <p className="muted">Some phones stop background apps, and reminders never show up. Let’s check yours.</p>
        <div className="card tight">
          <CheckRow title="Notifications" ok={checks.notif} onFix={async () => { const p = await askPermission(); if (p === 'granted' || p === 'unsupported') fix('notif') }} />
          <CheckRow title="Battery saver" sub="Can stop reminders on this phone" ok={checks.battery} onFix={() => fix('battery')} fixLabel="Fix" />
        </div>
        {!checks.battery && <BrandFix brand={brand} onBrand={setBrand} onDone={() => fix('battery')} />}
        <p className="small muted">Real notification permissions and a test reminder arrive in step 5.</p>
        <ReminderChips value={rem} onChange={setRem} />
        <label className="field"><span>At</span><input id="onb-time" type="time" className="inp short" value={time} onChange={(e) => setTime(e.target.value)} /></label>
        <div className="card tight"><div className="row"><div className="grow"><div className="t">Sunday digest</div><div className="s">What charges this week, every Sunday 8 PM</div></div><Toggle on={digest} onChange={setDigest} label="Sunday digest" /></div></div>
        <button className="btn pri block" onClick={finish}>Finish</button>
        <button className="link" onClick={finish}>Do this later</button>
      </>)}
    </section>
  )
}
