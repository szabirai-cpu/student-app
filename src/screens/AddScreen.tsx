import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import Screen from '../components/Screen'
import { useApp } from '../state/AppStore'
import { addDays, toISO, today } from '../lib/dates'
import { CURRENCIES, type Currency } from '../lib/money'
import { newId } from '../lib/state'
import type { Cycle } from '../lib/types'

export default function AddScreen() {
  const { state, saveSub } = useApp()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [cur, setCur] = useState<Currency>(state?.settings.cur ?? 'USD')
  const [cycle, setCycle] = useState<Cycle>('month')
  const [anchor, setAnchor] = useState(toISO(addDays(today(), 7)))
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const p = parseFloat(price.replace(/,/g, ''))
    if (!name.trim()) return setError('Add a name first.')
    if (Number.isNaN(p) || p < 0) return setError('Add a price, like 9.99.')
    await saveSub({ id: newId(), name: name.trim(), price: p, cur, cycle, anchor, cat: 'Other', startedAt: toISO(today()) })
    navigate('/subs')
  }

  return (
    <Screen title="Add a subscription">
      <form className="card stack" onSubmit={submit} noValidate>
        <label className="field"><span>Name</span><input id="add-name" className="inp" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Netflix" /></label>
        <div className="field"><span>Price</span>
          <div className="inline">
            <input id="add-price" className="inp" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="9.99" aria-label="Price" />
            <select id="add-cur" className="inp narrow" value={cur} onChange={(e) => setCur(e.target.value as Currency)} aria-label="Currency">{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
          </div>
        </div>
        <label className="field"><span>Repeats</span>
          <select id="add-cycle" className="inp" value={cycle} onChange={(e) => setCycle(e.target.value as Cycle)}>
            <option value="month">Every month</option><option value="year">Every year</option><option value="week">Every week</option>
          </select>
        </label>
        <label className="field"><span>Next charge</span><input id="add-date" type="date" className="inp" value={anchor} onChange={(e) => setAnchor(e.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn pri block" type="submit">Save subscription</button>
      </form>
      <p className="small muted">Templates, free trials, splitting, reminders and scanning come in step 4.</p>
    </Screen>
  )
}
