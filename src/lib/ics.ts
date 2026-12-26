// Calendar file (iCalendar) with every renewal as a repeating event and each trial's cancel-by day.
import { parseISO, toISO } from './dates'
import { formatMoney } from './money'
import { inTrial, isActive, nextCharge } from './subs'
import type { Subscription } from './types'

export function buildIcs(subs: Subscription[], today: Date): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Subwise//EN']
  const day = (d: Date) => toISO(d).replace(/-/g, '')
  for (const s of subs.filter(isActive)) {
    const n = nextCharge(s, today)
    if (n) {
      const freq = s.cycle === 'year' ? 'YEARLY' : s.cycle === 'week' ? 'WEEKLY' : 'MONTHLY'
      lines.push('BEGIN:VEVENT', `UID:${s.id}@subwise`, `DTSTART;VALUE=DATE:${day(n)}`, `SUMMARY:${s.name} renews · ${formatMoney(s.price, s.cur)}`, `RRULE:FREQ=${freq}`, 'END:VEVENT')
    }
    if (inTrial(s, today) && s.trial) {
      lines.push('BEGIN:VEVENT', `UID:${s.id}-trial@subwise`, `DTSTART;VALUE=DATE:${day(parseISO(s.trial.cancelBy))}`, `SUMMARY:Cancel ${s.name} trial today`, 'END:VEVENT')
    }
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}
