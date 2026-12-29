// The whole app state, its defaults, the example data and the fresh-start data.
import { addDays, addMonths, parseISO, toISO, toYM, type ISODate } from './dates'
import { convert, roundFor, type Currency } from './money'
import { catalogFor } from './catalog'
import type { Group, Subscription } from './types'
import type { SavedRates } from './rates'

export interface Settings {
  cur: Currency
  allowance: number          // per month, 0 = not set
  cap: number                // warn above this % of allowance
  rem: number[]              // default reminder days before
  time: string               // reminder time HH:MM
  digest: boolean
  lock: boolean
  hide: boolean
  theme: 'system' | 'light' | 'dark'
  checks: { notif: boolean; alarms: boolean; battery: boolean }
  brand: string
  termEnd: ISODate | ''
  termStart: ISODate | ''
  goal: { name: string; target: number }
  payHandle: string
  grad: ISODate | ''
  reverifyRemind: boolean
  /** Reminders with the app closed, through the reminder server. */
  push: boolean
}

export interface EndedTrial { name: string; outcome: 'cancelled' | 'kept'; date: ISODate; saved?: number; note?: string }
export interface Saving { date: ISODate; amt: number; why: string }
export interface BreakPlan { label: string; from: ISODate; to: ISODate; names: string[]; ids: string[]; saved: number }

export interface AppState {
  mode: 'demo' | 'fresh'
  settings: Settings
  subs: Subscription[]
  groups: Group[]
  endedTrials: EndedTrial[]
  savings: Saving[]
  hikeDismissed: string[]
  breakPlans: BreakPlan[]
  /** In-app alerts hidden by the user: alert id → hidden until this date (inclusive). */
  dismissed: Record<string, ISODate>
  /** Last good live exchange rates, or null until the first fetch. */
  rates: SavedRates | null
}

export function newId(): string {
  return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

export function defaultSettings(): Settings {
  return {
    cur: 'USD', allowance: 0, cap: 20, rem: [3, 0], time: '09:00', digest: true, lock: false, hide: false, theme: 'system',
    checks: { notif: false, alarms: false, battery: false }, brand: 'Samsung',
    termEnd: '', termStart: '', goal: { name: '', target: 0 }, payHandle: '', grad: '', reverifyRemind: true, push: false,
  }
}

/** The example set from the prototype, placed around `today` so it always looks current. */
export function demoState(today: Date): AppState {
  const td = (n: number) => toISO(addDays(today, n))
  const ym = (n: number) => toYM(addMonths(today, n))
  const settings: Settings = {
    ...defaultSettings(), allowance: 300, checks: { notif: true, alarms: true, battery: false },
    termEnd: td(48), termStart: td(86), goal: { name: 'Laptop fund', target: 250 },
  }
  const s = (o: Omit<Subscription, 'id'>): Subscription => ({ id: newId(), ...o })
  const subs: Subscription[] = [
    s({ name: 'Spotify Premium Student', plan: 'Student', price: 5.99, cur: 'USD', cycle: 'month', anchor: td(2), cat: 'Music', startedAt: td(-720), onStudent: true, fullPrice: 11.99, reverify: td(150), pay: 'Visa ••42', history: [{ date: td(-105), from: 4.99, to: 5.99 }], usage: { [ym(-2)]: 'yes', [ym(-1)]: 'yes' } }),
    s({ name: 'Perplexity Pro', plan: 'Pro', price: 20, cur: 'USD', cycle: 'month', anchor: td(3), cat: 'AI & productivity', startedAt: td(-4), trial: { ends: td(3), cancelBy: td(2), days: 7 }, pay: 'Visa ••42' }),
    s({ name: 'ChatGPT Plus', plan: 'Plus', price: 20, cur: 'USD', cycle: 'month', anchor: td(4), cat: 'AI & productivity', startedAt: td(-300), pay: 'Visa ••42', usage: { [ym(-2)]: 'yes', [ym(-1)]: 'yes' } }),
    s({ name: 'Notion Plus', plan: 'Plus', price: 10, cur: 'USD', cycle: 'month', anchor: td(8), cat: 'Study', startedAt: td(-200), pay: 'bKash', usage: { [ym(-2)]: 'some', [ym(-1)]: 'no' } }),
    s({ name: 'YouTube Premium', plan: 'Individual', price: 13.99, cur: 'USD', cycle: 'month', anchor: td(12), cat: 'Entertainment', startedAt: td(-590), pay: 'Visa ••42', history: [{ date: td(-470), from: 11.99, to: 13.99 }], usage: { [ym(-2)]: 'yes', [ym(-1)]: 'some' } }),
    s({ name: 'Canva Pro', plan: 'Pro · monthly', price: 11.99, cur: 'EUR', cycle: 'month', anchor: td(16), cat: 'Design', startedAt: td(-14), trial: { ends: td(16), cancelBy: td(15), days: 30 }, pay: 'Visa ••42' }),
    s({ name: 'iCloud+ 50 GB', plan: '50 GB', price: 0.99, cur: 'USD', cycle: 'month', anchor: td(24), cat: 'Storage', startedAt: td(-400), pay: 'App Store' }),
    s({ name: 'Netflix Premium', plan: 'Premium', price: 22.99, cur: 'USD', cycle: 'month', anchor: td(-16), cat: 'Entertainment', startedAt: td(-500), pay: 'Visa ••42', history: [{ date: td(-138), from: 19.99, to: 22.99 }],
      split: { people: ['You', 'Sam', 'Priya', 'Leo'], mode: 'equal', amounts: {}, payer: 'You', rotate: false, group: 'flat3b', paid: { [td(-16)]: { You: true, Sam: true, Leo: true } } } }),
    s({ name: 'Duolingo Super', plan: 'Yearly', price: 59.99, cur: 'USD', cycle: 'year', anchor: td(97), cat: 'Study', startedAt: td(-268), pay: 'Google Play', usage: { [ym(-1)]: 'no' } }),
    s({ name: 'Microsoft 365 Family', plan: 'Family', price: 99.99, cur: 'USD', cycle: 'year', anchor: td(-20), cat: 'AI & productivity', startedAt: td(-385), pay: 'Sam’s card',
      split: { people: ['You', 'Sam', 'Leo', 'Priya'], mode: 'equal', amounts: {}, payer: 'Sam', rotate: false, group: 'flat3b', paid: { [td(-20)]: { Sam: true, Leo: true, Priya: true } } } }),
    s({ name: 'Phone plan', plan: 'Prepaid', price: 1500, cur: 'BDT', cycle: 'month', anchor: td(6), cat: 'Bills', startedAt: td(-800), pay: 'bKash' }),
  ]
  return {
    mode: 'demo', settings, subs,
    groups: [
      { id: 'flat3b', name: 'Flat 3B', synced: true, members: [{ n: 'You', s: 'Owner' }, { n: 'Sam', s: 'Joined' }, { n: 'Leo', s: 'Joined' }, { n: 'Priya', s: 'Invited' }],
        feed: [{ t: td(-2), m: 'Leo marked Netflix as paid' }, { t: td(-9), m: 'Sam paid Microsoft 365 Family for the year' }, { t: td(-15), m: 'Netflix charged $22.99' }] },
      { id: 'study', name: 'Study group', synced: false, members: [{ n: 'You', s: 'Owner' }, { n: 'Ava', s: 'On this phone' }, { n: 'Ken', s: 'On this phone' }], feed: [] },
    ],
    endedTrials: [{ name: 'Disney+', outcome: 'cancelled', date: td(-52), saved: 13.99 }, { name: 'Spotify Premium', outcome: 'kept', date: td(-330), note: 'now Student plan' }],
    savings: [{ date: td(-52), amt: 13.99, why: 'Cancelled Disney+ trial in time' }, { date: td(-40), amt: 36, why: 'Spotify switched to student price (yearly)' }],
    hikeDismissed: [], breakPlans: [], dismissed: {}, rates: null,
  }
}

/** Answers from the onboarding steps. */
export interface OnboardingAnswers {
  cur: Currency
  allowance: number
  picked: string[]                                          // catalog names
  rows: Record<string, { date: ISODate; trial: boolean }>   // per picked name
  rem: number[]
  time: string
  digest: boolean
  checks: Settings['checks']
  brand: string
}

export function freshState(o: OnboardingAnswers, today: Date): AppState {
  const settings: Settings = { ...defaultSettings(), cur: o.cur, allowance: o.allowance || 0, rem: [...o.rem], time: o.time, digest: o.digest, checks: { ...o.checks }, brand: o.brand }
  const subs: Subscription[] = o.picked.map((name) => {
    const c = catalogFor(name)
    const row = o.rows[name]
    const anchor = row?.date || toISO(addDays(today, 7))
    // Local-currency services keep their own price; others are converted from USD to the chosen currency.
    const cur: Currency = c?.cur ?? o.cur
    const price = c ? (c.cur ? c.p : roundFor(convert(c.p, 'USD', o.cur), o.cur)) : 0
    const sub: Subscription = { id: newId(), name: c?.n ?? name, plan: c?.plans?.[0] ?? '', price, cur, cycle: c?.cy ?? 'month', anchor, cat: c?.c ?? 'Other', startedAt: toISO(today), pay: '' }
    if (row?.trial) sub.trial = { ends: anchor, cancelBy: toISO(addDays(parseISO(anchor), -1)), days: 30 }
    return sub
  })
  return { mode: 'fresh', settings, subs, groups: [], endedTrials: [], savings: [], hikeDismissed: [], breakPlans: [], dismissed: {}, rates: null }
}

/** Fills in fields added after a state was first saved, so older saved data keeps working. */
export function normalizeState(s: AppState): AppState {
  const d = defaultSettings()
  return {
    ...s,
    settings: { ...d, ...s.settings, checks: { ...d.checks, ...(s.settings?.checks ?? {}) }, goal: { ...d.goal, ...(s.settings?.goal ?? {}) } },
    endedTrials: s.endedTrials ?? [], savings: s.savings ?? [], hikeDismissed: s.hikeDismissed ?? [], breakPlans: s.breakPlans ?? [], dismissed: s.dismissed ?? {}, rates: s.rates ?? null,
  }
}
