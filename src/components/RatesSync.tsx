import { useEffect } from 'react'
import { useLoaded } from '../state/AppStore'
import { fetchRates, ratesDue } from '../lib/rates'

/** Fetches fresh exchange rates when the app opens or comes back online, at most once a day. */
export default function RatesSync() {
  const { state, update } = useLoaded()
  const due = ratesDue(state.rates, new Date())
  useEffect(() => {
    if (!due) return
    let alive = true
    const run = async () => {
      if (!navigator.onLine) return
      const r = await fetchRates()
      if (r && alive) await update((st) => ({ ...st, rates: r }))
    }
    void run()
    window.addEventListener('online', run)
    return () => { alive = false; window.removeEventListener('online', run) }
  }, [due, update])
  return null
}
