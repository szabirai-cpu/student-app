// New and edit subscription form.
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Chip, Toggle } from '../components/ui'
import { useLoaded } from '../state/AppStore'
import { CATEGORIES, catalogFor } from '../lib/catalog'
import { addDays, daysBetween, fmtShort, parseISO, toISO } from '../lib/dates'
import { CURRENCIES, convert, roundFor, type Currency } from '../lib/money'
import { isCounted, monthlyYours, nextCharge, totalMonthlyYours } from '../lib/subs'
import { newId } from '../lib/state'
import type { Cycle, Subscription } from '../lib/types'

interface Draft {
  name: string; plan: string; price: string; cur: Currency; cycle: Cycle; anchor: string; startedAt: string
  trialOn: boolean; cancelBy: string; reminders: number[]; splitOn: boolean; people: string; payer: string; group: string
  cat: string; pay: string; notes: string
}

export default function SubForm() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { state, now, ctx, money, update, showToast } = useLoaded()
  const navigate = useNavigate()
  const existing = id ? state.subs.find((s) => s.id === id) : undefined
  const main = state.settings.cur

  const base0 = (): Draft => ({ name: '', plan: '', price: '', cur: main, cycle: 'month', anchor: toISO(addDays(now, 7)), startedAt: toISO(now), trialOn: false, cancelBy: '', reminders: [...state.settings.rem], splitOn: false, people: '', payer: 'You', group: '', cat: 'Other', pay: '', notes: '' })
  const [d, setD] = useState<Draft>(() => {
    if (existing) {
      const n = nextCharge(existing, now)
      return {
        name: existing.name, plan: existing.plan ?? '', price: String(existing.price), cur: existing.cur, cycle: existing.cycle,
        anchor: existing.trial ? existing.trial.ends : n ? toISO(n) : existing.anchor, startedAt: existing.startedAt ?? '',
        trialOn: !!existing.trial, cancelBy: existing.trial?.cancelBy ?? existing.cancelBy ?? '', reminders: [...(existing.reminders ?? state.settings.rem)],
        splitOn: !!existing.split, people: existing.split ? existing.split.people.filter((p) => p !== 'You').join(', ') : '',
        payer: existing.split?.payer ?? 'You', group: existing.split?.group ?? '', cat: existing.cat, pay: existing.pay ?? '', notes: existing.notes ?? '',
      }
    }
    const pre = params.get('name')
    if (pre) {
      const cy = params.get('cycle')
      return { ...base0(), name: pre, price: params.get('price') ?? '', cur: (params.get('cur') as Currency) || main, cycle: cy === 'year' || cy === 'week' ? cy : 'month', anchor: params.get('anchor') || toISO(addDays(now, 7)), startedAt: params.get('start') || toISO(now), cat: params.get('cat') || catalogFor(pre)?.c || 'Other', plan: catalogFor(pre)?.plans?.[0] ?? '' }
    }
    const c = catalogFor(params.get('template') ?? '')
    const base = base0()
    if (!c) return base
    return { ...base, name: c.n, plan: c.plans?.[0] ?? (c.cy === 'year' ? 'Yearly' : 'Monthly'), price: String(c.cur ? c.p : roundFor(convert(c.p, 'USD', main), main)), cur: c.cur ?? main, cycle: c.cy ?? 'month', cat: c.c }
  })
  const [error, setError] = useState('')
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const plans = catalogFor(d.name)?.plans ?? ['Monthly', 'Yearly']
  const others = d.people.split(',').map((x) => x.trim()).filter(Boolean)
  const priceNum = parseFloat(d.price.replace(/,/g, ''))

  // Warn when this subscription would push the allowance share over the cap.
  let warn = ''
  const { allowance, cap } = state.settings
  if (allowance && cap && !Number.isNaN(priceNum) && !d.trialOn) {
    const factor = d.cycle === 'year' ? 1 / 12 : d.cycle === 'week' ? 52 / 12 : 1
    const mine = convert(priceNum, d.cur, main) * factor / (d.splitOn ? others.length + 1 : 1)
    const base = totalMonthlyYours(state.subs, ctx) - (existing && isCounted(existing, now) ? monthlyYours(existing, ctx) : 0)
    const pct = ((base + mine) / allowance) * 100
    if (pct > cap) warn = `With this, subscriptions take ${Math.round(pct)}% of your allowance. Your cap is ${cap}%.`
  }

  const save = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!d.name.trim()) return setError('Add a name first.')
    if (Number.isNaN(priceNum) || priceNum < 0) return setError('Add a price, like 9.99.')
    const s: Subscription = existing ? { ...existing } : { id: newId(), name: '', price: 0, cur: main, cycle: 'month', anchor: d.anchor, cat: 'Other' }
    if (existing && Math.abs(existing.price - priceNum) > 0.001) s.history = [...(existing.history ?? []), { date: toISO(now), from: existing.price, to: priceNum }]
    Object.assign(s, { name: d.name.trim(), plan: d.plan, price: priceNum, cur: d.cur, cycle: d.cycle, anchor: d.anchor || toISO(addDays(now, 7)), startedAt: d.startedAt || toISO(now), cat: d.cat, pay: d.pay, notes: d.notes, reminders: [...d.reminders] })
    s.trial = d.trialOn ? { ends: s.anchor, cancelBy: d.cancelBy || toISO(addDays(parseISO(s.anchor), -1)), days: existing?.trial?.days ?? Math.max(1, daysBetween(parseISO(s.startedAt!), parseISO(s.anchor))) } : null
    if (!d.trialOn) s.cancelBy = d.cancelBy || undefined
    if (d.splitOn) {
      let people = ['You', ...others]
      const g = state.groups.find((x) => x.id === d.group)
      if (g && !others.length) people = g.members.map((m) => m.n)
      const old = existing?.split
      s.split = { people, mode: old?.mode ?? 'equal', amounts: old?.amounts ?? {}, payer: people.includes(d.payer) ? d.payer : 'You', rotate: old?.rotate ?? false, group: d.group, paid: old?.paid ?? {} }
    } else s.split = null
    await update((st) => ({ ...st, subs: existing ? st.subs.map((x) => (x.id === s.id ? s : x)) : [...st.subs, s] }))
    showToast(existing ? 'Saved' : `Added ${s.name}`, s.trial ? `Trial alert set for ${fmtShort(parseISO(s.trial.cancelBy))}` : undefined)
    if (existing) navigate(-1)
    else navigate('/subs', { replace: true })
  }

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={existing ? 'Edit subscription' : 'New subscription'}>
      <form className="sheet-inner" onSubmit={save} noValidate>
        <header className="top bar">
          <button type="button" className="btn sm" onClick={() => navigate(-1)}>Cancel</button>
          <h2>{existing ? 'Edit subscription' : 'New subscription'}</h2>
          <button type="submit" className="btn sm pri">Save</button>
        </header>
        <div className="stack">
          <label className="field"><span>Name</span><input id="f-name" className="inp" value={d.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Netflix" /></label>
          <div className="field"><span>Plan</span><div className="chips">{plans.map((p) => <Chip key={p} on={d.plan === p} onClick={() => set('plan', p)}>{p}</Chip>)}</div></div>
          <div className="field"><span>Price</span>
            <div className="inline">
              <input id="f-price" className="inp" inputMode="decimal" value={d.price} onChange={(e) => set('price', e.target.value)} aria-label="Price" />
              <select id="f-cur" className="inp narrow" value={d.cur} onChange={(e) => set('cur', e.target.value as Currency)} aria-label="Currency">{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
            </div>
            {d.cur !== main && !Number.isNaN(priceNum) && <span className="small muted">≈ {money(convert(priceNum, d.cur, main))} at {state.rates ? 'today’s' : 'a sample'} rate. Totals use your currency ({main}).</span>}
          </div>
          <div className="grid2">
            <label className="field"><span>Repeats</span><select id="f-cycle" className="inp" value={d.cycle} onChange={(e) => set('cycle', e.target.value as Cycle)}><option value="month">Every month</option><option value="year">Every year</option><option value="week">Every week</option></select></label>
            <label className="field"><span>{d.trialOn ? 'First charge' : 'Next charge'}</span><input id="f-anchor" type="date" className="inp" value={d.anchor} onChange={(e) => set('anchor', e.target.value)} /></label>
          </div>
          <label className="field"><span>Started</span><input id="f-start" type="date" className="inp" value={d.startedAt} onChange={(e) => set('startedAt', e.target.value)} /></label>
          <div className="card stack">
            <div className="split"><b>Free trial</b><Toggle on={d.trialOn} onChange={(v) => set('trialOn', v)} label="Free trial" /></div>
            {d.trialOn && (<>
              <div className="grid2">
                <label className="field"><span>Trial ends</span><input id="f-tend" type="date" className="inp" value={d.anchor} onChange={(e) => set('anchor', e.target.value)} /></label>
                <label className="field"><span>Cancel by</span><input id="f-tcb" type="date" className="inp" value={d.cancelBy || (d.anchor ? toISO(addDays(parseISO(d.anchor), -1)) : '')} onChange={(e) => set('cancelBy', e.target.value)} /></label>
              </div>
              <p className="small muted">First charge {d.anchor ? fmtShort(parseISO(d.anchor)) : ''} unless you cancel. You’ll get a trial-ending alert with a cancel guide.</p>
            </>)}
            {!d.trialOn && <label className="field"><span>Cancel by (optional)</span><input id="f-cb" type="date" className="inp" value={d.cancelBy} onChange={(e) => set('cancelBy', e.target.value)} /></label>}
          </div>
          <div className="field"><span>Reminders</span><div className="chips">{([[7, '7 days before'], [3, '3 days before'], [1, '1 day before'], [0, 'Day of']] as const).map(([v, l]) => <Chip key={v} on={d.reminders.includes(v)} onClick={() => set('reminders', d.reminders.includes(v) ? d.reminders.filter((x) => x !== v) : [...d.reminders, v])}>{l}</Chip>)}</div></div>
          <div className="card stack">
            <div className="split"><div><b>Split with friends</b><p className="small muted">Pick people or a group and track who owes you.</p></div><Toggle on={d.splitOn} onChange={(v) => set('splitOn', v)} label="Split with friends" /></div>
            {d.splitOn && (<>
              {state.groups.length > 0 && <div className="chips">{state.groups.map((g) => <Chip key={g.id} on={d.group === g.id} onClick={() => setD((x) => ({ ...x, group: x.group === g.id ? '' : g.id, people: x.group === g.id ? x.people : g.members.filter((m) => m.n !== 'You').map((m) => m.n).join(', ') }))}>{g.name}</Chip>)}</div>}
              <label className="field"><span>Other people (comma separated)</span><input id="f-people" className="inp" value={d.people} onChange={(e) => set('people', e.target.value)} placeholder="Sam, Priya" /></label>
              <label className="field"><span>Who pays the service</span><select id="f-payer" className="inp" value={d.payer} onChange={(e) => set('payer', e.target.value)}>{['You', ...others].map((p) => <option key={p}>{p}</option>)}</select></label>
            </>)}
          </div>
          <div className="grid2">
            <label className="field"><span>Category</span><select id="f-cat" className="inp" value={d.cat} onChange={(e) => set('cat', e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="field"><span>Paid with</span><input id="f-pay" className="inp" value={d.pay} onChange={(e) => set('pay', e.target.value)} placeholder="Visa ••42, bKash…" /></label>
          </div>
          <label className="field"><span>Notes</span><textarea id="f-notes" className="inp" rows={3} value={d.notes} onChange={(e) => set('notes', e.target.value)} /></label>
          {warn && <div className="alert bad"><p className="small">{warn}</p></div>}
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn pri block">Save subscription</button>
        </div>
      </form>
    </div>
  )
}
