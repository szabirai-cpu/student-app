// Numbers for Insights, Worth it, the savings goal and Wrapped.
import { addMonths, parseISO, toYM } from './dates'
import { convert, activeRates } from './money'
import { inTrial, isCounted, monthEvents, monthlyFactor, monthlyYours, occurrences, usageVerdict, yourPortion, type Ctx } from './subs'
import type { AppState } from './state'
import type { Subscription, Usage } from './types'

const conv = (v: number, cur: Subscription['cur'], ctx: Ctx) => convert(v, cur, ctx.currency, ctx.rates ?? activeRates())

/** Your share for each of the next 12 months, and the heaviest one. */
export function next12Months(subs: Subscription[], ctx: Ctx) {
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = addMonths(new Date(ctx.today.getFullYear(), ctx.today.getMonth(), 1), i)
    const value = monthEvents(subs, d.getFullYear(), d.getMonth(), ctx).filter((e) => e.type === 'charge' && !inTrial(e.sub, ctx.today)).reduce((a, e) => a + e.yours, 0)
    return { date: d, value }
  })
  const max = Math.max(1, ...months.map((m) => m.value))
  const heaviest = months.reduce((a, b) => (b.value > a.value ? b : a), months[0])
  return { months, max, heaviest }
}

/** Monthly share by category, biggest first. */
export function byCategory(subs: Subscription[], ctx: Ctx): [string, number][] {
  const out: Record<string, number> = {}
  for (const s of subs.filter((x) => isCounted(x, ctx.today))) out[s.cat] = (out[s.cat] ?? 0) + monthlyYours(s, ctx)
  return Object.entries(out).sort((a, b) => b[1] - a[1])
}

/** Price changes this calendar year and what they add per month. */
export function hikesThisYear(subs: Subscription[], ctx: Ctx) {
  const y = ctx.today.getFullYear()
  const list = subs.flatMap((s) => (s.history ?? []).filter((h) => parseISO(h.date).getFullYear() === y).map((h) => ({ sub: s, change: h })))
  const perMonth = list.reduce((a, x) => a + conv(x.change.to - x.change.from, x.sub.cur, ctx) * monthlyFactor(x.sub), 0)
  return { list, perMonth }
}

export const unused = (subs: Subscription[], today: Date) => subs.filter((s) => isCounted(s, today) && usageVerdict(s)?.level === 'bad')

export const savedThisYear = (st: AppState, today: Date) =>
  st.savings.filter((x) => parseISO(x.date).getFullYear() === today.getFullYear()).reduce((a, x) => a + x.amt, 0)

export function setUsage(st: AppState, id: string, value: Usage, today: Date): AppState {
  const k = toYM(today)
  return { ...st, subs: st.subs.map((s) => (s.id === id ? { ...s, usage: { ...(s.usage ?? {}), [k]: value } } : s)) }
}

/** Subs sorted for "Worth it?": barely used first, then most expensive. */
export function worthList(subs: Subscription[], ctx: Ctx) {
  return subs.filter((s) => isCounted(s, ctx.today))
    .map((s) => ({ sub: s, verdict: usageVerdict(s), monthly: monthlyYours(s, ctx) }))
    .sort((a, b) => (a.verdict?.level === 'bad' ? -1 : 1) - (b.verdict?.level === 'bad' ? -1 : 1) || b.monthly - a.monthly)
}

/** Year-in-review numbers, from Jan 1 to today. */
export function wrapped(st: AppState, ctx: Ctx) {
  const y = ctx.today.getFullYear()
  const from = new Date(y, 0, 1)
  const per = st.subs.map((s) => {
    const n = occurrences(s, from, ctx.today).length
    const full = n * conv(s.price, s.cur, ctx)
    return { sub: s, yours: full * yourPortion(s), full }
  }).filter((x) => x.yours > 0).sort((a, b) => b.yours - a.yours)
  const hikes = st.subs.flatMap((s) => (s.history ?? []).filter((h) => parseISO(h.date).getFullYear() === y && h.to > h.from)
    .map((h) => ({ sub: s, cost: occurrences(s, parseISO(h.date), ctx.today).length * conv(h.to - h.from, s.cur, ctx) * yourPortion(s) })))
  return {
    year: y, from,
    total: per.reduce((a, x) => a + x.yours, 0),
    count: per.length,
    top: per[0],
    splitSaved: per.reduce((a, x) => a + (x.full - x.yours), 0),
    sharedCount: st.subs.filter((s) => s.split).length,
    trialsBeaten: st.endedTrials.filter((e) => e.outcome === 'cancelled' && parseISO(e.date).getFullYear() === y).length,
    hikeCost: hikes.reduce((a, x) => a + x.cost, 0),
    hikeNames: [...new Set(hikes.map((x) => x.sub.name.split(' ')[0]))],
    preview: ctx.today.getMonth() < 11,
  }
}

/** Plain-text summary for parents or whoever helps pay. `fmt` formats money in your currency. */
export function summaryText(st: AppState, ctx: Ctx, fmt: (v: number) => string): string {
  const counted = st.subs.filter((s) => isCounted(s, ctx.today)).sort((a, b) => monthlyYours(b, ctx) - monthlyYours(a, ctx))
  const total = counted.reduce((a, s) => a + monthlyYours(s, ctx), 0)
  const month = ctx.today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const al = st.settings.allowance
  return [
    `Subscriptions summary · ${month}`,
    `I pay ${fmt(total)} a month (${fmt(total * 12)} a year).`,
    ...counted.map((s) => `• ${s.name}: ${fmt(monthlyYours(s, ctx))}/mo${s.split ? ' (my share)' : ''}`),
    ...(al ? [`That’s ${Math.round((total / al) * 100)}% of my ${fmt(al)} monthly allowance.`] : []),
    `Trials running: ${st.subs.filter((s) => inTrial(s, ctx.today)).map((s) => s.name).join(', ') || 'none'}.`,
  ].join('\n')
}

