import { describe, expect, it } from 'vitest'
import { allowanceSummary, breakRows, breakWindow, cancelSub, keepTrial, removeBreakPlan, saveBreakPlan, switchToStudent } from './actions'
import { demoState } from './state'
import { isCounted, nextCharge, occurrences, studentOffer } from './subs'
import { addDays, toISO } from './dates'

const today = new Date(2026, 11, 26)
const ctx = { today, currency: 'USD' as const }
const fresh = () => demoState(today)
const byName = (st: ReturnType<typeof fresh>, n: string) => st.subs.find((s) => s.name === n)!

describe('cancel and trials', () => {
  it('cancelling a trial logs a beaten trial and a saving', () => {
    const st = fresh()
    const id = byName(st, 'Perplexity Pro').id
    const r = cancelSub(st, id, ctx)
    expect(r.wasTrial).toBe(true)
    expect(r.saved).toBe(20)
    expect(byName(r.state, 'Perplexity Pro').status).toBe('cancelled')
    expect(r.state.endedTrials[r.state.endedTrials.length - 1]).toMatchObject({ name: 'Perplexity Pro', outcome: 'cancelled' })
    expect(r.state.savings).toHaveLength(st.savings.length + 1)
    expect(nextCharge(byName(r.state, 'Perplexity Pro'), addDays(today, 10))).toBeNull()
  })
  it('keeping a trial makes it a normal sub', () => {
    const st = fresh()
    const next = keepTrial(st, byName(st, 'Canva Pro').id, today)
    expect(byName(next, 'Canva Pro').trial).toBeNull()
    expect(isCounted(byName(next, 'Canva Pro'), today)).toBe(true)
    expect(next.endedTrials[next.endedTrials.length - 1].outcome).toBe('kept')
  })
})

describe('student prices', () => {
  it('switches YouTube to the student price and records history', () => {
    const st = fresh()
    const yt = byName(st, 'YouTube Premium')
    expect(studentOffer(yt, ctx)).not.toBeNull()
    const r = switchToStudent(st, yt.id, ctx)
    const after = byName(r.state, 'YouTube Premium')
    expect(after.price).toBe(7.99)
    expect(after.fullPrice).toBe(13.99)
    expect(after.onStudent).toBe(true)
    expect(after.history?.[after.history.length - 1]).toMatchObject({ from: 13.99, to: 7.99 })
    expect(r.save).toBeCloseTo(72, 0)
    expect(studentOffer(after, ctx)).toBeNull()
  })
})

describe('break planner', () => {
  it('works out the window and which subs charge in it', () => {
    const w = breakWindow('2027-01-10', '2027-02-15')
    expect(toISO(w.from)).toBe('2027-01-11')
    expect(toISO(w.to)).toBe('2027-02-14')
    expect(w.valid).toBe(true)
    expect(breakWindow('2027-02-15', '2027-01-10').valid).toBe(false)
    const rows = breakRows(fresh().subs, w.from, w.to, today)
    expect(rows.find((r) => r.sub.name === 'Netflix Premium')?.pausable).toBe(false)
    expect(rows.find((r) => r.sub.name === 'ChatGPT Plus')?.pausable).toBe(true)
  })
  it('saving a plan pauses charges and removing it brings them back', () => {
    const st = fresh()
    const gpt = byName(st, 'ChatGPT Plus')
    const end = toISO(addDays(today, 10)), start = toISO(addDays(today, 70))
    const { from, to } = breakWindow(end, start)
    const before = occurrences(gpt, from, to).length
    expect(before).toBeGreaterThan(0)
    const saved = saveBreakPlan(st, 'Winter break', end, start, new Set([gpt.id]), ctx)
    expect(saved.breakPlans).toHaveLength(1)
    expect(saved.breakPlans[0].saved).toBeCloseTo(before * 20)
    expect(saved.settings.termEnd).toBe(end)
    expect(occurrences(byName(saved, 'ChatGPT Plus'), from, to)).toHaveLength(0)
    const removed = removeBreakPlan(saved, 0)
    expect(removed.breakPlans).toHaveLength(0)
    expect(occurrences(byName(removed, 'ChatGPT Plus'), from, to)).toHaveLength(before)
  })
  it('exam periods do not overwrite term dates', () => {
    const st = fresh()
    const gpt = byName(st, 'ChatGPT Plus')
    const next = saveBreakPlan(st, 'Exam period', toISO(addDays(today, 1)), toISO(addDays(today, 40)), new Set([gpt.id]), ctx)
    expect(next.settings.termEnd).toBe(st.settings.termEnd)
  })
})

describe('allowance', () => {
  it('lists shares and finds the yearly spike month', () => {
    const s = allowanceSummary(fresh(), ctx)
    expect(s.mine).toBeGreaterThan(0)
    expect(s.list[0].value).toBeGreaterThanOrEqual(s.list[s.list.length - 1].value)
    expect(s.months).toHaveLength(12)
    expect(s.spike.yearly?.sub.cycle).toBe('year')
  })
})
