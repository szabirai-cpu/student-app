import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { SubwiseDB } from './db'
import { demoState, freshState, newId } from './state'
import { parseISO } from './dates'
import { inTrial, totalMonthlyYours } from './subs'

const today = parseISO('2026-10-24')

describe('example and fresh-start data', () => {
  it('places the example set around today', () => {
    const s = demoState(today)
    expect(s.mode).toBe('demo')
    expect(s.subs).toHaveLength(11)
    expect(s.subs.filter((x) => inTrial(x, today)).map((x) => x.name)).toEqual(['Perplexity Pro', 'Canva Pro'])
    expect(totalMonthlyYours(s.subs, { today, currency: 'USD' })).toBeGreaterThan(50)
  })
  it('builds fresh-start subs from onboarding answers, converting prices', () => {
    const s = freshState({ cur: 'BDT', allowance: 5000, picked: ['Netflix', 'Chorki'], rows: { Netflix: { date: '2026-11-01', trial: true } }, rem: [1], time: '20:00', digest: false, checks: { notif: true, alarms: true, battery: true }, brand: 'Xiaomi / Redmi' }, today)
    const netflix = s.subs.find((x) => x.name === 'Netflix')!
    expect(netflix.cur).toBe('BDT')
    expect(netflix.price).toBe(Math.round(15.49 * 119.5))
    expect(netflix.trial).toEqual({ ends: '2026-11-01', cancelBy: '2026-10-31', days: 30 })
    expect(s.subs.find((x) => x.name === 'Chorki')!.price).toBe(99)
    expect(s.settings.allowance).toBe(5000)
  })
})

describe('on-device database', () => {
  it('starts empty, then saves and reloads everything', async () => {
    const db = new SubwiseDB('test-' + newId())
    expect(await db.load()).toBeNull()
    const s = demoState(today)
    await db.replaceAll(s)
    const back = await db.load()
    expect(back?.subs).toHaveLength(11)
    expect(back?.groups.map((g) => g.name).sort()).toEqual(['Flat 3B', 'Study group'])
    expect(back?.settings.allowance).toBe(300)
    expect(back?.savings).toHaveLength(2)
  })
  it('adds, edits and deletes a subscription', async () => {
    const db = new SubwiseDB('test-' + newId())
    await db.replaceAll(freshState({ cur: 'USD', allowance: 0, picked: [], rows: {}, rem: [3, 0], time: '09:00', digest: true, checks: { notif: false, alarms: false, battery: false }, brand: 'Samsung' }, today))
    const sub = { id: 'a', name: 'Gym', price: 25, cur: 'USD' as const, cycle: 'month' as const, anchor: '2026-11-01', cat: 'Bills' }
    await db.putSub(sub)
    await db.putSub({ ...sub, price: 30 })
    expect((await db.load())?.subs).toEqual([{ ...sub, price: 30 }])
    await db.deleteSub('a')
    expect((await db.load())?.subs).toEqual([])
  })
  it('clears everything on delete all', async () => {
    const db = new SubwiseDB('test-' + newId())
    await db.replaceAll(demoState(today))
    await db.clearAll()
    expect(await db.load()).toBeNull()
  })
})
