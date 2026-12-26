// Subscription rules: when charges happen, what they cost per month, and who owes what.
// Every function takes the date to treat as today, so the rules are testable.
import { addDays, addMonths, daysBetween, parseISO, toISO, toYM } from './dates'
import { convert, type Currency, type Rates, SAMPLE_RATES } from './money'
import { catalogFor } from './catalog'
import type { Subscription } from './types'

export interface Ctx { today: Date; currency: Currency; rates?: Rates }
const conv = (amount: number, from: Currency, ctx: Ctx) => convert(amount, from, ctx.currency, ctx.rates ?? SAMPLE_RATES)

// ---------- charge dates ----------

/** The k-th charge counted from the anchor date (k may be negative). */
export function occurrence(s: Subscription, k: number): Date {
  const a = parseISO(s.anchor)
  if (s.cycle === 'week') return addDays(a, 7 * k)
  if (s.cycle === 'year') return addMonths(a, 12 * k)
  return addMonths(a, k)
}

/** False for dates before the start, inside a free trial or a pause, or after cancelling. */
export function isChargeable(s: Subscription, d: Date): boolean {
  if (s.status === 'cancelled' && s.endedAt && d > parseISO(s.endedAt)) return false
  if (s.startedAt && d < parseISO(s.startedAt)) return false
  if (s.trial && d < parseISO(s.trial.ends)) return false
  if ((s.pauses ?? []).some((p) => d >= parseISO(p.from) && d <= parseISO(p.to))) return false
  return true
}

/** Charge dates from `from` to `to`, inclusive. */
export function occurrences(s: Subscription, from: Date, to: Date): Date[] {
  const a = parseISO(s.anchor)
  let k: number
  if (s.cycle === 'week') k = Math.floor(daysBetween(a, from) / 7) - 1
  else {
    const md = (from.getFullYear() - a.getFullYear()) * 12 + from.getMonth() - a.getMonth()
    k = s.cycle === 'year' ? Math.floor(md / 12) - 1 : md - 1
  }
  const out: Date[] = []
  for (let i = 0; i < 1000; i++, k++) {
    const d = occurrence(s, k)
    if (d > to) break
    if (d >= from && isChargeable(s, d)) out.push(d)
  }
  return out
}

export const isActive = (s: Subscription) => s.status !== 'cancelled'
export const inTrial = (s: Subscription, today: Date) => !!(s.trial && isActive(s) && parseISO(s.trial.ends) >= today)
/** Counted in totals: active and not in a free trial. */
export const isCounted = (s: Subscription, today: Date) => isActive(s) && !inTrial(s, today)

export function nextCharge(s: Subscription, today: Date): Date | null {
  if (!isActive(s)) return null
  return occurrences(s, today, addDays(today, 800))[0] ?? null
}
export function lastCharge(s: Subscription, today: Date): Date | null {
  const r = occurrences(s, addDays(today, -800), today)
  return r[r.length - 1] ?? null
}

// ---------- cost ----------

export const monthlyFactor = (s: Subscription) => (s.cycle === 'year' ? 1 / 12 : s.cycle === 'week' ? 52 / 12 : 1)

/** Your share of the price, from 0 to 1. */
export function yourPortion(s: Subscription): number {
  if (!s.split) return 1
  const n = s.split.people.length || 1
  if (s.split.mode === 'custom') {
    const a = Number(s.split.amounts?.You)
    if (!Number.isNaN(a) && s.split.amounts?.You != null && s.price) return Math.min(1, a / s.price)
  }
  return 1 / n
}

/** What one person pays per charge, in the subscription's own currency. */
export function personAmount(s: Subscription, name: string): number {
  if (!s.split) return name === 'You' ? s.price : 0
  const n = s.split.people.length || 1
  if (s.split.mode === 'custom' && s.split.amounts?.[name] != null) return Number(s.split.amounts[name])
  return s.price / n
}

export const monthlyFull = (s: Subscription, ctx: Ctx) => conv(s.price, s.cur, ctx) * monthlyFactor(s)
export const monthlyYours = (s: Subscription, ctx: Ctx) => monthlyFull(s, ctx) * yourPortion(s)
export const totalMonthlyYours = (subs: Subscription[], ctx: Ctx) => subs.filter((s) => isCounted(s, ctx.today)).reduce((a, s) => a + monthlyYours(s, ctx), 0)
export const totalMonthlyFull = (subs: Subscription[], ctx: Ctx) => subs.filter((s) => isCounted(s, ctx.today)).reduce((a, s) => a + monthlyFull(s, ctx), 0)

/** Your share of everything charged since the start date (or the last year), up to today. */
export function totalSpent(s: Subscription, ctx: Ctx): number {
  const from = s.startedAt ? parseISO(s.startedAt) : addDays(ctx.today, -365)
  return occurrences(s, from, ctx.today).length * conv(s.price, s.cur, ctx) * yourPortion(s)
}

// ---------- months and calendar ----------

export interface CalendarEvent { date: Date; sub: Subscription; type: 'charge' | 'trial'; full: number; yours: number }

export function monthEvents(subs: Subscription[], year: number, month: number, ctx: Ctx): CalendarEvent[] {
  const from = new Date(year, month, 1)
  const to = new Date(year, month + 1, 0)
  const out: CalendarEvent[] = []
  for (const s of subs) {
    for (const d of occurrences(s, from, to)) {
      const trialEnd = !!(s.trial && toISO(d) === s.trial.ends && parseISO(s.trial.ends) >= ctx.today)
      const full = conv(s.price, s.cur, ctx)
      out.push({ date: d, sub: s, type: trialEnd ? 'trial' : 'charge', full, yours: full * yourPortion(s) })
    }
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime())
}

/** Totals for a month: full price, your share, and your share still to pay from today on. Trials are not counted. */
export function monthTotals(subs: Subscription[], year: number, month: number, ctx: Ctx) {
  const events = monthEvents(subs, year, month, ctx).filter((e) => e.type === 'charge' && !inTrial(e.sub, ctx.today))
  let full = 0, yours = 0, left = 0
  for (const e of events) {
    full += e.full
    yours += e.yours
    if (e.date >= ctx.today) left += e.yours
  }
  return { full, yours, left, events }
}

export function trialsEndingWithin(subs: Subscription[], days: number, today: Date): Subscription[] {
  return subs.filter((s) => inTrial(s, today) && daysBetween(today, parseISO(s.trial!.ends)) <= days)
}

// ---------- splits ----------

export function payerFor(s: Subscription, d: Date): string {
  if (!s.split) return 'You'
  if (s.split.rotate) return s.split.people[(d.getFullYear() * 12 + d.getMonth()) % s.split.people.length]
  return s.split.payer || 'You'
}

/** The charge date that "who has paid" is tracked against right now. */
export function periodKey(s: Subscription, today: Date): string {
  const l = lastCharge(s, today)
  if (l) return toISO(l)
  const n = nextCharge(s, today)
  return n ? toISO(n) : s.anchor
}

export interface Debt { person: string; sub: Subscription; amount: number }

/** What friends owe you and what you owe them for the current period, in your currency. */
export function balances(subs: Subscription[], ctx: Ctx) {
  const owedToYou: Debt[] = []
  const youOwe: Debt[] = []
  for (const s of subs) {
    if (!s.split || !isActive(s)) continue
    const k = periodKey(s, ctx.today)
    const payer = payerFor(s, parseISO(k))
    const paid = s.split.paid?.[k] ?? {}
    if (payer === 'You') {
      for (const p of s.split.people) if (p !== 'You' && !paid[p]) owedToYou.push({ person: p, sub: s, amount: conv(personAmount(s, p), s.cur, ctx) })
    } else if (!paid.You) youOwe.push({ person: payer, sub: s, amount: conv(personAmount(s, 'You'), s.cur, ctx) })
  }
  const sum = (l: Debt[]) => l.reduce((a, d) => a + d.amount, 0)
  return { owed: sum(owedToYou), owe: sum(youOwe), owedToYou, youOwe }
}

// ---------- student plans, usage, price hikes ----------

/** A cheaper student plan for this sub, with the yearly saving in your currency. */
export function studentOffer(s: Subscription, ctx: Ctx): { price: number; save: number; how?: string } | null {
  if (s.onStudent || !isActive(s) || inTrial(s, ctx.today)) return null
  const c = catalogFor(s.name)
  if (!c || c.st == null) return null
  const student = conv(c.st, 'USD', ctx)
  const current = monthlyFull(s, ctx)
  const ok = s.cycle === 'month' ? current - student > 0.5 : current > student
  return ok ? { price: c.st, save: (current - student) * 12, how: c.stHow } : null
}
export const studentSavings = (subs: Subscription[], ctx: Ctx) => subs.reduce((a, s) => a + (studentOffer(s, ctx)?.save ?? 0), 0)

export type Verdict = { level: 'good' | 'neutral' | 'bad'; text: string }
/** Judges the last three monthly check-ins. */
export function usageVerdict(s: Subscription): Verdict | null {
  const u = s.usage ?? {}
  const vals = Object.keys(u).sort().slice(-3).map((k) => u[k])
  if (!vals.length) return null
  const no = vals.filter((v) => v === 'no').length
  const yes = vals.filter((v) => v === 'yes').length
  if (vals[vals.length - 1] === 'no') return { level: 'bad', text: 'Not used last check-in' }
  if (no >= 2) return { level: 'bad', text: 'Mostly unused' }
  if (yes === vals.length) return { level: 'good', text: 'Used every month' }
  return { level: 'neutral', text: 'Used sometimes' }
}
export const needsCheckin = (subs: Subscription[], today: Date) => subs.filter((s) => isCounted(s, today) && !(s.usage ?? {})[toYM(today)])

/** A known price rise in the catalog that this sub hasn't picked up yet. */
export function priceHikeFor(s: Subscription, dismissed: string[] = []) {
  if (!isActive(s) || dismissed.includes(s.id)) return null
  const h = catalogFor(s.name)?.hike
  if (h && s.cur === h.cur && Math.abs(s.price - h.from) < 0.01) return h
  return null
}
