// Which reminders to send and when, and which alerts to show inside the app.
// Part 2 of step 5 sends the schedule to a push server, so each reminder carries only a time and a short label.
import { addDays, daysBetween, fmtDay, parseISO, toISO, type ISODate } from './dates'
import { convert, formatMoney, activeRates } from './money'
import { balances, inTrial, isCounted, nextCharge, occurrences, periodKey, yourPortion, type Ctx } from './subs'
import type { AppState } from './state'
import type { Subscription } from './types'

export type ReminderKind = 'charge' | 'trial' | 'cancelBy' | 'breakStart' | 'breakEnd' | 'reverify' | 'graduation' | 'digest'

export interface ScheduledReminder {
  id: string          // stable, so the same reminder is never sent twice
  at: Date            // local date and time to show it
  kind: ReminderKind
  subId?: string
  title: string
  body: string
}

const per = (s: Subscription) => (s.cycle === 'year' ? '/yr' : s.cycle === 'week' ? '/wk' : '/mo')
const whenWord = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`)

/** A date at the reminder time, e.g. "09:00". */
export function atTime(d: Date, time: string): Date {
  const [h, m] = time.split(':').map((x) => parseInt(x, 10))
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), Number.isNaN(h) ? 9 : h, Number.isNaN(m) ? 0 : m)
}

/** Every reminder due from `now` up to `horizon` days ahead, soonest first. */
export function scheduleReminders(st: AppState, ctx: Ctx, now: Date, horizon = 60): ScheduledReminder[] {
  const { settings } = st
  const today = ctx.today
  const end = addDays(today, horizon)
  const out: ScheduledReminder[] = []
  const add = (r: ScheduledReminder) => { if (r.at >= now && r.at <= atTime(end, '23:59')) out.push(r) }

  for (const s of st.subs) {
    if (s.status === 'cancelled') continue
    const days = s.reminders ?? settings.rem

    if (inTrial(s, today) && s.trial) {
      const cb = parseISO(s.trial.cancelBy)
      const ends = parseISO(s.trial.ends)
      // Day before the cancel-by date, and on it.
      for (const d of [addDays(cb, -1), cb]) {
        const n = daysBetween(d, ends)
        add({ id: `trial:${s.id}:${toISO(d)}`, at: atTime(d, settings.time), kind: 'trial', subId: s.id,
          title: `${s.name} trial ends ${whenWord(n)}`, body: `Cancel by ${fmtDay(cb)} to skip ${formatMoney(s.price, s.cur)}${per(s)}.` })
      }
      continue
    }

    if (isCounted(s, today)) {
      for (const charge of occurrences(s, today, addDays(end, Math.max(0, ...days)))) {
        for (const before of days) {
          const d = addDays(charge, -before)
          add({ id: `charge:${s.id}:${toISO(charge)}:${before}`, at: atTime(d, settings.time), kind: 'charge', subId: s.id,
            title: `${s.name} renews ${whenWord(before)}`, body: `${formatMoney(s.price, s.cur)}${s.split ? ` · your share ${formatMoney(s.price * yourPortion(s), s.cur)}` : ''}` })
        }
      }
      if (s.cancelBy) {
        const d = parseISO(s.cancelBy)
        add({ id: `cancelBy:${s.id}:${s.cancelBy}`, at: atTime(d, settings.time), kind: 'cancelBy', subId: s.id,
          title: `Cancel ${s.name} today`, body: `You asked to be reminded. That skips the next ${formatMoney(s.price, s.cur)} charge.` })
      }
      if (s.onStudent && s.reverify && settings.reverifyRemind) {
        const d = addDays(parseISO(s.reverify), -14)
        add({ id: `reverify:${s.id}:${s.reverify}`, at: atTime(d, settings.time), kind: 'reverify', subId: s.id,
          title: `Re-verify your ${s.name} student plan`, body: `Due ${fmtDay(parseISO(s.reverify))}, or it goes back to full price.` })
      }
    }
  }

  for (const p of st.breakPlans) {
    const startDay = addDays(parseISO(p.from), -1)
    add({ id: `breakStart:${p.from}:${p.label}`, at: atTime(startDay, settings.time), kind: 'breakStart',
      title: `${p.label} starts tomorrow`, body: `Cancel ${p.names.join(', ')} to save ${formatMoney(p.saved, settings.cur)}.` })
    const endDay = parseISO(p.to)
    add({ id: `breakEnd:${p.to}:${p.label}`, at: atTime(endDay, settings.time), kind: 'breakEnd',
      title: `${p.label} ends tomorrow`, body: `Turn ${p.names.join(', ')} back on if you want them.` })
  }

  if (settings.grad) {
    const d = addDays(parseISO(settings.grad), -30)
    add({ id: `graduation:${settings.grad}`, at: atTime(d, settings.time), kind: 'graduation',
      title: 'Student prices end in a month', body: 'Check which subscriptions go up after you graduate.' })
  }

  if (settings.digest) {
    // Sundays at 8 PM: what charges in the coming week.
    for (let d = new Date(today); d <= end; d = addDays(d, 1)) {
      if (d.getDay() !== 0) continue
      const week = st.subs.filter((s) => isCounted(s, today)).flatMap((s) => occurrences(s, addDays(d, 1), addDays(d, 7)).map(() => s))
      if (!week.length) continue
      const total = week.reduce((a, s) => a + convert(s.price, s.cur, settings.cur, ctx.rates ?? activeRates()) * yourPortion(s), 0)
      add({ id: `digest:${toISO(d)}`, at: atTime(d, '20:00'), kind: 'digest',
        title: `This week: ${week.length} charge${week.length > 1 ? 's' : ''} · ${formatMoney(total, settings.cur)}`, body: [...new Set(week.map((s) => s.name.split(' ')[0]))].slice(0, 4).join(', ') })
    }
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime())
}

// ---------- in-app alerts ----------

export type AlertKind = 'trial' | 'charge' | 'cancelBy' | 'owe' | 'digest' | 'group'
export interface InAppAlert { id: string; kind: AlertKind; subId?: string; title: string; body: string }

/** Alerts to show inside the app right now. This is the backup for when a push doesn't arrive. */
export function inAppAlerts(st: AppState, ctx: Ctx): InAppAlert[] {
  const { settings } = st
  const today = ctx.today
  const out: InAppAlert[] = []
  for (const s of st.subs) {
    if (inTrial(s, today) && s.trial) {
      const n = daysBetween(today, parseISO(s.trial.ends))
      if (n <= 3) out.push({ id: `trial:${s.id}:${s.trial.ends}`, kind: 'trial', subId: s.id, title: `${s.name} trial ends ${whenWord(n)}`, body: `Cancel by ${fmtDay(parseISO(s.trial.cancelBy))} to skip ${formatMoney(s.price, s.cur)}${per(s)}.` })
      continue
    }
    if (!isCounted(s, today)) continue
    const next = nextCharge(s, today)
    const days = s.reminders ?? settings.rem
    if (next && days.length) {
      const k = daysBetween(today, next)
      if (k <= Math.max(...days)) out.push({ id: `charge:${s.id}:${toISO(next)}`, kind: 'charge', subId: s.id, title: `${s.name} renews ${whenWord(k)}`, body: `${formatMoney(s.price, s.cur)}${per(s)}` })
    }
    if (s.cancelBy) {
      const k = daysBetween(today, parseISO(s.cancelBy))
      if (k >= 0 && k <= 1) out.push({ id: `cancelBy:${s.id}:${s.cancelBy}`, kind: 'cancelBy', subId: s.id, title: `Cancel ${s.name} ${whenWord(k)}`, body: 'You asked to be reminded.' })
    }
  }
  for (const d of balances(st.subs, ctx).youOwe) {
    out.push({ id: `owe:${d.sub.id}:${periodKey(d.sub, today)}`, kind: 'owe', subId: d.sub.id, title: `You owe ${d.person} ${formatMoney(d.amount, settings.cur)}`, body: `${d.sub.name} · ${st.groups.find((g) => g.id === d.sub.split?.group)?.name ?? 'shared'}` })
  }
  for (const g of st.groups) for (const f of g.feed.slice(0, 2)) {
    if (daysBetween(parseISO(f.t), today) <= 7 && !f.m.startsWith('You ')) out.push({ id: `group:${g.id}:${f.t}:${f.m}`, kind: 'group', title: f.m, body: g.name })
  }
  const order: AlertKind[] = ['trial', 'cancelBy', 'owe', 'charge', 'digest', 'group']
  return out.filter((a) => !isHidden(st, a.id, today)).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
}

const isHidden = (st: AppState, id: string, today: Date) => { const until = st.dismissed[id]; return !!until && parseISO(until) >= today }

/** Hides an alert for good (until its date has passed), or for one day when snoozed. */
export function hideAlert(st: AppState, id: string, today: Date, snoozeDays?: number): AppState {
  const until: ISODate = snoozeDays ? toISO(addDays(today, snoozeDays - 1)) : toISO(addDays(today, 3650))
  // Drop entries that have expired so the list doesn't grow forever.
  const kept = Object.fromEntries(Object.entries(st.dismissed).filter(([, u]) => parseISO(u) >= today))
  return { ...st, dismissed: { ...kept, [id]: until } }
}
