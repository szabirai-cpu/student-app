// Finds subscriptions in pasted bank, card or bKash alert messages. Runs on the device only.
import { toISO } from './dates'
import type { Currency } from './money'
import { CATALOG } from './catalog'
import type { Cycle } from './types'

export interface SmsMatch { name: string; price: number; cur: Currency; date: string; known: boolean; cat: string; cycle: Cycle; duplicate: boolean }

const CURRENCY_PATTERNS: [RegExp, Currency][] = [
  [/(BDT|Tk\.?|৳)/i, 'BDT'], [/(INR|Rs\.?|₹)/i, 'INR'], [/(EUR|€)/i, 'EUR'], [/(GBP|£)/i, 'GBP'],
  [/(CAD|CA\$)/i, 'CAD'], [/(AUD|A\$)/i, 'AUD'], [/(USD|US\$|\$)/i, 'USD'],
]
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const AMOUNT = /(BDT|Tk\.?|৳|INR|Rs\.?|₹|EUR|€|GBP|£|CAD|CA\$|AUD|A\$|USD|US\$|\$)\s?([\d,]+(?:\.\d{1,2})?)/i

/** `tracked` is the list of names already tracked, used to flag duplicates. */
export function parseSms(text: string, today: Date, tracked: string[] = []): SmsMatch[] {
  const blocks = text.split(/\n\s*\n|\n(?=[A-Za-z]+:)/).map((x) => x.trim()).filter(Boolean)
  const out: SmsMatch[] = []
  for (const b of blocks) {
    const m = b.match(AMOUNT)
    if (!m) continue
    const cur = (CURRENCY_PATTERNS.find(([r]) => r.test(m[1])) ?? [null, 'USD'])[1] as Currency
    const price = parseFloat(m[2].replace(/,/g, ''))
    const low = b.toLowerCase()
    // Prefer the longest matching name, so "Disney+ Hotstar" wins over "Disney+".
    const byName = CATALOG.filter((x) => low.includes(x.n.toLowerCase())).sort((x, y) => y.n.length - x.n.length)[0]
    const c = byName
      ?? CATALOG.find((x) => (x.alias ?? []).some((a) => low.includes(a)) || low.replace(/\s/g, '').includes(x.n.toLowerCase().replace(/\s/g, '')))
    const name = c ? c.n : ((b.match(/\b(?:at|to)\s+([A-Z][A-Z0-9 .*+&-]{2,30})/) ?? [])[1] ?? 'Unknown merchant').replace(/\s+(on|for)\b.*$/i, '').trim()

    let date = toISO(today)
    const dm = b.match(/(\d{1,2})[-/](\d{1,2}|[A-Za-z]{3})[-/](\d{2,4})/)
    if (dm) {
      const yr = +dm[3] < 100 ? 2000 + +dm[3] : +dm[3]
      const mi = Number.isNaN(+dm[2]) ? MONTHS.indexOf(dm[2].toLowerCase().slice(0, 3)) : +dm[2] - 1
      if (mi >= 0) date = toISO(new Date(yr, mi, +dm[1]))
    } else {
      const dm2 = b.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s(\d{1,2})/i)
      if (dm2) {
        const mi = MONTHS.indexOf(dm2[1].toLowerCase())
        let d = new Date(today.getFullYear(), mi, +dm2[2])
        if (d > today) d = new Date(today.getFullYear() - 1, mi, +dm2[2])
        date = toISO(d)
      }
    }
    const first = c ? c.n.toLowerCase().split(' ')[0] : ''
    const duplicate = !!c && tracked.some((t) => t.toLowerCase().startsWith(first))
    out.push({ name, price, cur, date, known: !!c, cat: c ? c.c : 'Other', cycle: c?.cy ?? 'month', duplicate })
  }
  return out
}
