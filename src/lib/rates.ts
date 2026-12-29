// Live exchange rates. Fetched at most once a day from a free API that includes BDT and INR,
// and saved on the device so totals still work offline.
import { CURRENCIES, type Rates } from './money'

export interface SavedRates {
  values: Rates        // units per 1 USD
  date: string         // when the source last updated them (ISO)
  fetchedAt: string    // when this phone fetched them (ISO)
  source: string
}

export const RATES_URL = 'https://open.er-api.com/v6/latest/USD'
export const RATES_SOURCE = 'ExchangeRate-API (open.er-api.com)'
const DAY = 24 * 3600 * 1000

/** Reads the API's answer. Returns null unless every currency we support has a sensible rate. */
export function parseRates(json: unknown, now: Date): SavedRates | null {
  const j = json as { result?: string; base_code?: string; time_last_update_unix?: number; rates?: Record<string, unknown> }
  if (!j || j.result !== 'success' || j.base_code !== 'USD' || !j.rates) return null
  const values = {} as Rates
  for (const c of CURRENCIES) {
    const v = c === 'USD' ? 1 : Number(j.rates[c])
    if (!Number.isFinite(v) || v <= 0) return null
    values[c] = v
  }
  const updated = j.time_last_update_unix ? new Date(j.time_last_update_unix * 1000) : now
  return { values, date: updated.toISOString(), fetchedAt: now.toISOString(), source: RATES_SOURCE }
}

/** True when there are no saved rates, or they were fetched more than a day ago. */
export const ratesDue = (saved: SavedRates | null | undefined, now: Date) =>
  !saved || now.getTime() - Date.parse(saved.fetchedAt) > DAY

/** Fetches fresh rates. Returns null when offline or the answer looks wrong, so the last good rates stay. */
export async function fetchRates(now = new Date(), fetchFn: typeof fetch = fetch): Promise<SavedRates | null> {
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 10_000)
    const res = await fetchFn(RATES_URL, { signal: ctrl.signal, cache: 'no-store' })
    clearTimeout(t)
    if (!res.ok) return null
    return parseRates(await res.json(), now)
  } catch {
    return null
  }
}
