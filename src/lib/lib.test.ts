import { describe, expect, it } from 'vitest'
import { addMonths, daysBetween, parseISO, relativeLabel, toISO } from './dates'
import { convert, formatMoney, roundFor } from './money'
import {
  balances, inTrial, isCounted, monthTotals, monthlyFull, monthlyYours, nextCharge, occurrences, personAmount,
  priceHikeFor, studentOffer, totalSpent, trialsEndingWithin, usageVerdict, type Ctx,
} from './subs'
import { parseSms } from './sms'
import { buildIcs } from './ics'
import { catalogFor } from './catalog'
import type { Subscription } from './types'

const today = parseISO('2026-10-24')
const ctx: Ctx = { today, currency: 'USD' }
const sub = (o: Partial<Subscription>): Subscription => ({ id: 'x', name: 'Test', price: 10, cur: 'USD', cycle: 'month', anchor: '2026-10-12', cat: 'Other', ...o })
const iso = (d: Date | null) => (d ? toISO(d) : null)

describe('dates', () => {
  it('clamps month ends', () => {
    expect(toISO(addMonths(parseISO('2026-01-31'), 1))).toBe('2026-02-28')
    expect(toISO(addMonths(parseISO('2028-01-31'), 1))).toBe('2028-02-29')
  })
  it('counts days and labels them', () => {
    expect(daysBetween(today, parseISO('2026-11-03'))).toBe(10)
    expect(relativeLabel(parseISO('2026-10-25'), today)).toBe('Tomorrow')
    expect(relativeLabel(parseISO('2027-01-29'), today)).toBe('in 3 months')
  })
})

describe('money', () => {
  it('converts through USD', () => {
    expect(convert(11.99, 'EUR', 'USD')).toBeCloseTo(13.03, 2)
    expect(convert(1, 'USD', 'BDT')).toBe(119.5)
  })
  it('rounds and formats taka as whole numbers', () => {
    expect(roundFor(1499.6, 'BDT')).toBe(1500)
    expect(formatMoney(1500, 'BDT')).toBe('৳1,500')
    expect(formatMoney(5.5, 'USD')).toBe('$5.50')
    expect(formatMoney(5.5, 'USD', { hidden: true })).toBe('$•••')
  })
})

describe('charge dates', () => {
  it('finds the next monthly, yearly and weekly charge', () => {
    expect(iso(nextCharge(sub({ anchor: '2026-10-12' }), today))).toBe('2026-11-12')
    expect(iso(nextCharge(sub({ cycle: 'year', anchor: '2026-01-29' }), today))).toBe('2027-01-29')
    expect(iso(nextCharge(sub({ cycle: 'week', anchor: '2026-10-20' }), today))).toBe('2026-10-27')
  })
  it('counts a charge on today', () => {
    expect(iso(nextCharge(sub({ anchor: '2026-09-24' }), today))).toBe('2026-10-24')
  })
  it('keeps charges on the 31st on the last day of short months', () => {
    const d = occurrences(sub({ anchor: '2026-01-31' }), parseISO('2026-02-01'), parseISO('2026-04-30')).map(toISO)
    expect(d).toEqual(['2026-02-28', '2026-03-31', '2026-04-30'])
  })
  it('skips charges before the start date, during a pause and after cancelling', () => {
    const s = sub({ startedAt: '2026-11-01', pauses: [{ from: '2026-12-01', to: '2027-01-15' }] })
    expect(occurrences(s, today, parseISO('2027-02-28')).map(toISO)).toEqual(['2026-11-12', '2027-02-12'])
    const c = sub({ status: 'cancelled', endedAt: '2026-10-20' })
    expect(nextCharge(c, today)).toBeNull()
  })
})

describe('trials', () => {
  const t = sub({ anchor: '2026-10-27', trial: { ends: '2026-10-27', cancelBy: '2026-10-26' }, price: 20 })
  it('is free until it ends and not counted in totals', () => {
    expect(inTrial(t, today)).toBe(true)
    expect(isCounted(t, today)).toBe(false)
    expect(trialsEndingWithin([t], 7, today)).toHaveLength(1)
  })
  it('marks the end date as a trial event, then charges monthly', () => {
    const m = monthTotals([t], 2026, 9, ctx)
    expect(m.yours).toBe(0)
    expect(iso(nextCharge(t, parseISO('2026-10-28')))).toBe('2026-11-27')
  })
})

describe('costs and splits', () => {
  const netflix = sub({ name: 'Netflix Premium', price: 22.99, anchor: '2026-10-08', split: { people: ['You', 'Sam', 'Priya', 'Leo'], mode: 'equal', amounts: {}, payer: 'You', rotate: false, group: '', paid: { '2026-10-08': { You: true, Sam: true, Leo: true } } } })
  const m365 = sub({ name: 'Microsoft 365 Family', price: 100, cycle: 'year', anchor: '2026-10-04', split: { people: ['You', 'Sam', 'Leo', 'Priya'], mode: 'equal', amounts: {}, payer: 'Sam', rotate: false, group: '', paid: { '2026-10-04': { Sam: true } } } })
  it('converts yearly plans to a monthly figure', () => {
    expect(monthlyFull(m365, ctx)).toBeCloseTo(8.33, 2)
    expect(monthlyYours(m365, ctx)).toBeCloseTo(2.08, 2)
  })
  it('handles custom split amounts', () => {
    const s = sub({ price: 20, split: { people: ['You', 'Ava'], mode: 'custom', amounts: { You: 15, Ava: 5 }, payer: 'You', rotate: false, group: '', paid: {} } })
    expect(personAmount(s, 'Ava')).toBe(5)
    expect(monthlyYours(s, ctx)).toBe(15)
  })
  it('works out who owes whom this period', () => {
    const b = balances([netflix, m365], ctx)
    expect(b.owedToYou.map((d) => d.person)).toEqual(['Priya'])
    expect(b.owed).toBeCloseTo(5.75, 2)
    expect(b.youOwe[0].person).toBe('Sam')
    expect(b.owe).toBe(25)
  })
  it('rotates the payer by month', () => {
    const r = { ...netflix, split: { ...netflix.split!, rotate: true, paid: {} } }
    const b = balances([r], { ...ctx, today: parseISO('2026-11-10') })
    expect(b.owe + b.owed).toBeGreaterThan(0)
  })
  it('totals a month with your share and what is left', () => {
    const m = monthTotals([sub({ anchor: '2026-10-05' }), sub({ anchor: '2026-10-30' }), netflix], 2026, 9, ctx)
    expect(m.full).toBeCloseTo(42.99, 2)
    expect(m.left).toBe(10)
  })
  it('totals what you have spent so far', () => {
    expect(totalSpent(sub({ startedAt: '2026-07-12', anchor: '2026-07-12' }), ctx)).toBe(40)
  })
})

describe('student plans, usage and price hikes', () => {
  it('offers a student price only when it saves money', () => {
    expect(studentOffer(sub({ name: 'YouTube Premium', price: 13.99 }), ctx)?.save).toBeCloseTo(72, 0)
    expect(studentOffer(sub({ name: 'Spotify Premium Student', price: 5.99, onStudent: true }), ctx)).toBeNull()
    expect(studentOffer(sub({ name: 'ChatGPT Plus', price: 20 }), ctx)).toBeNull()
  })
  it('judges usage from the last three check-ins', () => {
    expect(usageVerdict(sub({ usage: { '2026-08': 'yes', '2026-09': 'yes', '2026-10': 'yes' } }))?.level).toBe('good')
    expect(usageVerdict(sub({ usage: { '2026-09': 'some', '2026-10': 'no' } }))?.level).toBe('bad')
    expect(usageVerdict(sub({}))).toBeNull()
  })
  it('spots a known price rise', () => {
    expect(priceHikeFor(sub({ name: 'Netflix Premium', price: 22.99 }))?.to).toBe(24.99)
    expect(priceHikeFor(sub({ name: 'Netflix Premium', price: 24.99 }))).toBeNull()
  })
  it('finds catalog entries by prefix', () => {
    expect(catalogFor('Spotify Premium Student')?.n).toBe('Spotify')
  })
})

describe('bank SMS parser', () => {
  const text = `Your Visa card ending 42 was charged USD 20.00 at OPENAI *CHATGPT SUBSCR on 21-10-26.

bKash: You have paid Tk 99.00 to CHORKI. Fee Tk 0.00. TrxID 9KX2LMN on 22/10/2026

Txn alert: INR 149.00 debited from A/c XX1234 for DISNEY+ HOTSTAR on 20-Oct-26.

Purchase of $13.99 at GOOGLE *YouTubePremium approved, card ••42, Oct 12.`
  it('reads merchant, amount, currency and date', () => {
    const r = parseSms(text, today, ['YouTube Premium'])
    expect(r.map((x) => [x.name, x.price, x.cur, x.date])).toEqual([
      ['ChatGPT Plus', 20, 'USD', '2026-10-21'],
      ['Chorki', 99, 'BDT', '2026-10-22'],
      ['Disney+ Hotstar', 149, 'INR', '2026-10-20'],
      ['YouTube Premium', 13.99, 'USD', '2026-10-12'],
    ])
    expect(r[3].duplicate).toBe(true)
  })
  it('ignores messages without an amount', () => {
    expect(parseSms('Your OTP is 123456', today)).toEqual([])
  })
})

describe('calendar export', () => {
  it('writes a repeating renewal and a trial deadline', () => {
    const ics = buildIcs([sub({ id: 'a', name: 'Spotify' }), sub({ id: 'b', name: 'Canva', anchor: '2026-11-09', trial: { ends: '2026-11-09', cancelBy: '2026-11-08' } })], today)
    expect(ics).toContain('DTSTART;VALUE=DATE:20261112')
    expect(ics).toContain('RRULE:FREQ=MONTHLY')
    expect(ics).toContain('SUMMARY:Cancel Canva trial today')
  })
})
