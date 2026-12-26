// Calendar-date helpers. Dates are local midnight; ISO strings are YYYY-MM-DD.
export type ISODate = string

export const DAY_MS = 864e5

export function stripTime(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}
export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** Year-month key, e.g. 2026-12. */
export function toYM(d: Date): string {
  return toISO(d).slice(0, 7)
}
export function parseISO(s: ISODate): Date {
  const [y, m, d] = String(s).split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}
export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}
/** Adds months, clamping to the last day (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(d: Date, n: number): Date {
  const y = d.getFullYear()
  const m = d.getMonth() + n
  const last = new Date(y, m + 1, 0).getDate()
  return new Date(y, m, Math.min(d.getDate(), last))
}
/** Whole days from a to b (negative when b is earlier). */
export function daysBetween(a: Date, b: Date): number {
  return Math.round((stripTime(b).getTime() - stripTime(a).getTime()) / DAY_MS)
}
export function today(): Date {
  return stripTime(new Date())
}

/** "Today", "Tomorrow", "in 5 days", "in 2 months", "3 days ago". */
export function relativeLabel(d: Date, now: Date): string {
  const n = daysBetween(now, d)
  if (n === 0) return 'Today'
  if (n === 1) return 'Tomorrow'
  if (n === -1) return 'Yesterday'
  if (n < 0) return `${Math.abs(n)} days ago`
  if (n < 45) return `in ${n} days`
  const m = Math.round(n / 30.4)
  return `in ${m} month${m > 1 ? 's' : ''}`
}
