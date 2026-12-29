import { afterEach, describe, expect, it } from 'vitest'
import { fetchRates, parseRates, ratesDue } from './rates'
import { SAMPLE_RATES, activeRates, convert, setActiveRates } from './money'
import { demoState, normalizeState } from './state'
import { monthlyFull } from './subs'

const now = new Date('2026-12-29T02:00:00Z')
const answer = { result: 'success', base_code: 'USD', time_last_update_unix: 1767052801,
  rates: { USD: 1, EUR: 0.95, GBP: 0.8, INR: 85.5, BDT: 122.3, CAD: 1.4, AUD: 1.55, JPY: 150 } }

afterEach(() => setActiveRates(null))

describe('live rates', () => {
  it('reads the API answer and keeps only our currencies', () => {
    const r = parseRates(answer, now)!
    expect(r.values.BDT).toBe(122.3)
    expect(Object.keys(r.values).sort()).toEqual(['AUD', 'BDT', 'CAD', 'EUR', 'GBP', 'INR', 'USD'])
    expect(r.date).toBe(new Date(1767052801 * 1000).toISOString())
    expect(r.fetchedAt).toBe(now.toISOString())
  })
  it('rejects answers that are failed, for another base, or missing a currency', () => {
    expect(parseRates({ ...answer, result: 'error' }, now)).toBeNull()
    expect(parseRates({ ...answer, base_code: 'EUR' }, now)).toBeNull()
    expect(parseRates({ ...answer, rates: { ...answer.rates, BDT: undefined } }, now)).toBeNull()
    expect(parseRates({ ...answer, rates: { ...answer.rates, INR: -1 } }, now)).toBeNull()
    expect(parseRates(null, now)).toBeNull()
  })
  it('is due when missing or older than a day', () => {
    expect(ratesDue(null, now)).toBe(true)
    const r = parseRates(answer, new Date(now.getTime() - 3600_000))!
    expect(ratesDue(r, now)).toBe(false)
    expect(ratesDue(parseRates(answer, new Date(now.getTime() - 25 * 3600_000)), now)).toBe(true)
  })
  it('keeps the last rates when offline or the service fails', async () => {
    const offline = (() => Promise.reject(new TypeError('Failed to fetch'))) as unknown as typeof fetch
    expect(await fetchRates(now, offline)).toBeNull()
    const bad = (() => Promise.resolve(new Response('oops', { status: 500 }))) as unknown as typeof fetch
    expect(await fetchRates(now, bad)).toBeNull()
    const ok = (() => Promise.resolve(new Response(JSON.stringify(answer)))) as unknown as typeof fetch
    expect((await fetchRates(now, ok))?.values.BDT).toBe(122.3)
  })
  it('every conversion switches to the saved rates', () => {
    expect(convert(1, 'USD', 'BDT')).toBe(SAMPLE_RATES.BDT)
    setActiveRates(parseRates(answer, now)!.values)
    expect(activeRates().BDT).toBe(122.3)
    expect(convert(10, 'USD', 'BDT')).toBeCloseTo(1223)
    const phone = demoState(new Date(2026, 11, 29)).subs.find((s) => s.name === 'Phone plan')!
    expect(monthlyFull(phone, { today: new Date(2026, 11, 29), currency: 'USD' })).toBeCloseTo(1500 / 122.3)
  })
  it('older saved data without rates loads with rates set to null', () => {
    const { rates: _r, ...old } = demoState(now)
    void _r
    expect(normalizeState(old as never).rates).toBeNull()
  })
})
