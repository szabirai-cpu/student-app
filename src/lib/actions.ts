// State changes for part 2 screens: cancel, keep a trial, switch to a student price, break plans.
// Each takes the state and returns a new one, so they are easy to test.
import { addDays, addMonths, daysBetween, parseISO, toISO } from './dates'
import { convert, roundFor, activeRates } from './money'
import { inTrial, isCounted, monthEvents, monthlyYours, occurrences, studentOffer, totalMonthlyYours, type Ctx } from './subs'
import type { AppState, BreakPlan } from './state'
import type { Subscription } from './types'

const round2 = (v: number) => Math.round(v * 100) / 100
const replaceSub = (st: AppState, s: Subscription): AppState => ({ ...st, subs: st.subs.map((x) => (x.id === s.id ? s : x)) })

/** Marks a sub cancelled and records the saving. Returns the new state and the monthly amount saved. */
export function cancelSub(st: AppState, id: string, ctx: Ctx): { state: AppState; saved: number; wasTrial: boolean } {
  const s = st.subs.find((x) => x.id === id)
  if (!s) return { state: st, saved: 0, wasTrial: false }
  const wasTrial = inTrial(s, ctx.today)
  const saved = round2(monthlyYours(s, ctx))
  const date = toISO(ctx.today)
  const next = replaceSub(st, { ...s, status: 'cancelled', endedAt: date })
  return {
    wasTrial, saved,
    state: {
      ...next,
      endedTrials: wasTrial ? [...st.endedTrials, { name: s.name, outcome: 'cancelled', date, saved }] : st.endedTrials,
      savings: [...st.savings, { date, amt: saved, why: wasTrial ? `Cancelled ${s.name} trial in time` : `Cancelled ${s.name} (first month)` }],
    },
  }
}

/** Keeps a trial: it becomes a normal subscription from its first charge. */
export function keepTrial(st: AppState, id: string, today: Date): AppState {
  const s = st.subs.find((x) => x.id === id)
  if (!s?.trial) return st
  return { ...replaceSub(st, { ...s, trial: null }), endedTrials: [...st.endedTrials, { name: s.name, outcome: 'kept', date: toISO(today) }] }
}

/** Sets a "remind me to cancel" date. */
export const setCancelBy = (st: AppState, id: string, date: string): AppState => {
  const s = st.subs.find((x) => x.id === id)
  return s ? replaceSub(st, { ...s, cancelBy: date }) : st
}

/** Switches a sub to its student price and logs a yearly saving. */
export function switchToStudent(st: AppState, id: string, ctx: Ctx): { state: AppState; save: number } {
  const s = st.subs.find((x) => x.id === id)
  const offer = s && studentOffer(s, ctx)
  if (!s || !offer) return { state: st, save: 0 }
  const price = s.cur === 'USD' ? offer.price : roundFor(convert(offer.price, 'USD', s.cur, ctx.rates ?? activeRates()), s.cur)
  const date = toISO(ctx.today)
  const next: Subscription = {
    ...s, history: [...(s.history ?? []), { date, from: s.price, to: price }], fullPrice: s.price, price,
    onStudent: true, reverify: toISO(addMonths(ctx.today, 12)), plan: 'Student',
  }
  const save = round2(offer.save)
  return { save, state: { ...replaceSub(st, next), savings: [...st.savings, { date, amt: save, why: `Switched ${s.name} to student price (yearly)` }] } }
}

/** How much your student prices go up by each month after graduating. */
export const graduationIncrease = (subs: Subscription[], ctx: Ctx) =>
  subs.filter((s) => s.onStudent && s.status !== 'cancelled')
    .reduce((a, s) => a + convert((s.fullPrice ?? s.price) - s.price, s.cur, ctx.currency, ctx.rates ?? activeRates()) * (s.cycle === 'year' ? 1 / 12 : s.cycle === 'week' ? 52 / 12 : 1), 0)

// ---------- break planner ----------

export interface BreakRow { sub: Subscription; charges: Date[]; pausable: boolean }

/** The break runs from the day after term ends to the day before the next term starts. */
export function breakWindow(termEnd: string, termStart: string) {
  const from = addDays(parseISO(termEnd), 1)
  const to = addDays(parseISO(termStart), -1)
  return { from, to, valid: to >= from, weeks: Math.max(0, Math.round((daysBetween(from, to) + 1) / 7)) }
}

/** Subs that charge inside the break. Shared subs can't be paused by one person. */
export function breakRows(subs: Subscription[], from: Date, to: Date, today: Date): BreakRow[] {
  return subs
    .filter((s) => isCounted(s, today) || inTrial(s, today))
    .map((s) => ({ sub: s, charges: occurrences(s, from, to).filter((d) => !(s.trial && toISO(d) === s.trial.ends)), pausable: !s.split }))
    .filter((r) => r.charges.length > 0)
}

/** Default picks: not shared, and not bills or storage. */
export const defaultPick = (s: Subscription) => !s.split && s.cat !== 'Bills' && s.cat !== 'Storage'

export function breakSavings(rows: BreakRow[], picked: Set<string>, ctx: Ctx) {
  const chosen = rows.filter((r) => r.pausable && picked.has(r.sub.id))
  return {
    chosen,
    skips: chosen.reduce((a, r) => a + r.charges.length, 0),
    saved: chosen.reduce((a, r) => a + r.charges.length * convert(r.sub.price, r.sub.cur, ctx.currency, ctx.rates ?? activeRates()), 0),
  }
}

/** Adds pauses to the chosen subs and saves the plan. Term dates are remembered unless it's an exam period. */
export function saveBreakPlan(st: AppState, label: string, termEnd: string, termStart: string, picked: Set<string>, ctx: Ctx): AppState {
  const { from, to, valid } = breakWindow(termEnd, termStart)
  if (!valid) return st
  const { chosen, saved } = breakSavings(breakRows(st.subs, from, to, ctx.today), picked, ctx)
  if (!chosen.length) return st
  const ids = new Set(chosen.map((r) => r.sub.id))
  const pause = { from: toISO(from), to: toISO(to) }
  const plan: BreakPlan = { label, from: pause.from, to: pause.to, names: chosen.map((r) => r.sub.name), ids: [...ids], saved: round2(saved) }
  return {
    ...st,
    subs: st.subs.map((s) => (ids.has(s.id) ? { ...s, pauses: [...(s.pauses ?? []), pause] } : s)),
    settings: label === 'Exam period' ? st.settings : { ...st.settings, termEnd, termStart },
    breakPlans: [...st.breakPlans, plan],
  }
}

/** Removes a plan and the pauses it added. */
export function removeBreakPlan(st: AppState, index: number): AppState {
  const p = st.breakPlans[index]
  if (!p) return st
  return {
    ...st,
    subs: st.subs.map((s) => (p.ids.includes(s.id) ? { ...s, pauses: (s.pauses ?? []).filter((x) => !(x.from === p.from && x.to === p.to)) } : s)),
    breakPlans: st.breakPlans.filter((_, i) => i !== index),
  }
}

// ---------- allowance ----------

/** Your monthly share against the allowance, each sub's share, and the most expensive month in the next 12. */
export function allowanceSummary(st: AppState, ctx: Ctx) {
  const mine = totalMonthlyYours(st.subs, ctx)
  const list = st.subs.filter((s) => isCounted(s, ctx.today)).map((s) => ({ sub: s, value: monthlyYours(s, ctx) })).sort((a, b) => b.value - a.value)
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = addMonths(new Date(ctx.today.getFullYear(), ctx.today.getMonth(), 1), i)
    const events = monthEvents(st.subs, d.getFullYear(), d.getMonth(), ctx).filter((e) => e.type === 'charge' && !inTrial(e.sub, ctx.today))
    return { date: d, value: events.reduce((a, e) => a + e.yours, 0), yearly: events.find((e) => e.sub.cycle === 'year') }
  })
  const spike = months.reduce((a, b) => (b.value > a.value ? b : a), months[0])
  return { mine, list, months, spike }
}
