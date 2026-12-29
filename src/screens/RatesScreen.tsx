import { useState } from 'react'
import { Sheet } from '../components/ui'
import { useLoaded } from '../state/AppStore'
import { CURRENCIES, CURRENCY_NAME, SAMPLE_RATES, SYMBOL, convert, isWhole } from '../lib/money'
import { fetchRates } from '../lib/rates'

const fmtDate = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })

export default function RatesScreen() {
  const { state, update, showToast } = useLoaded()
  const [busy, setBusy] = useState(false)
  const main = state.settings.cur
  const saved = state.rates
  const rates = saved?.values ?? SAMPLE_RATES

  const refresh = async () => {
    setBusy(true)
    const r = await fetchRates()
    setBusy(false)
    if (!r) return showToast('Couldn’t update rates', navigator.onLine ? 'The rates service didn’t answer. Your last rates are still used.' : 'You’re offline. Your last rates are still used.')
    await update((st) => ({ ...st, rates: r }))
    showToast('Rates updated')
  }

  return (
    <Sheet title="Exchange rates">
      <div className={saved ? 'alert good' : 'alert trial'}>
        <div className="grow">
          <b>{saved ? 'Live rates' : 'Sample rates'}</b>
          <p className="small">{saved ? `From ${saved.source}, updated ${fmtDate(saved.date)}. They refresh once a day when you’re online, and the last ones are kept for offline use.` : 'Live rates haven’t been fetched yet, so totals use built-in sample rates. Connect to the internet and tap Update.'}</p>
        </div>
      </div>
      <p className="label">1 {main} is worth</p>
      <div className="card tight">
        {CURRENCIES.filter((c) => c !== main).map((c) => {
          const v = convert(1, main, c, rates)
          const digits = v >= 100 ? 2 : 4
          return (
            <div key={c} className="row">
              <div className="grow"><div className="t">{c}</div><div className="s">{CURRENCY_NAME[c]}</div></div>
              <div className="r num">{SYMBOL[c]}{v.toLocaleString('en-US', { maximumFractionDigits: isWhole(c) ? 2 : digits, minimumFractionDigits: 2 })}</div>
            </div>
          )
        })}
      </div>
      <button className="btn soft block" onClick={refresh} disabled={busy}>{busy ? 'Updating…' : 'Update now'}</button>
      <p className="small muted">Rates are for tracking only. Your bank or card may use a slightly different rate and add a fee.</p>
    </Sheet>
  )
}
