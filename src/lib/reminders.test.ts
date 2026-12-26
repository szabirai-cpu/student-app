import { describe, expect, it } from 'vitest'
import { atTime, hideAlert, inAppAlerts, scheduleReminders } from './reminders'
import { demoState } from './state'
import { addDays, toISO } from './dates'

const today = new Date(2026, 11, 26)
const now = new Date(2026, 11, 26, 8, 0)
const ctx = { today, currency: 'USD' as const }
const fresh = () => demoState(today)

describe('scheduled reminders', () => {
  it('schedules charge reminders at the reminder time, on each chosen day', () => {
    const st = fresh()
    const r = scheduleReminders(st, ctx, now, 30)
    const gpt = st.subs.find((s) => s.name === 'ChatGPT Plus')!
    const mine = r.filter((x) => x.subId === gpt.id)
    // Charges in 4 days; defaults are 3 days before and the day of.
    expect(mine[0].at).toEqual(atTime(addDays(today, 1), '09:00'))
    expect(mine[0].title).toBe('ChatGPT Plus renews in 3 days')
    expect(mine[1].at).toEqual(atTime(addDays(today, 4), '09:00'))
    expect(mine[1].title).toBe('ChatGPT Plus renews today')
    expect(new Set(r.map((x) => x.id)).size).toBe(r.length)
    expect(r.every((x, i) => i === 0 || r[i - 1].at <= x.at)).toBe(true)
  })
  it('warns the day before a trial’s cancel-by date and on it, and skips charge reminders for trials', () => {
    const st = fresh()
    const px = st.subs.find((s) => s.name === 'Perplexity Pro')!
    const mine = scheduleReminders(st, ctx, now, 30).filter((x) => x.subId === px.id)
    expect(mine.map((x) => x.kind)).toEqual(['trial', 'trial'])
    expect(mine.map((x) => toISO(x.at))).toEqual([toISO(addDays(today, 1)), toISO(addDays(today, 2))])
  })
  it('never schedules anything in the past or for cancelled subs', () => {
    const st = fresh()
    st.subs = st.subs.map((s) => (s.name === 'ChatGPT Plus' ? { ...s, status: 'cancelled' as const, endedAt: toISO(today) } : s))
    const late = new Date(2026, 11, 26, 23, 0)
    const r = scheduleReminders(st, ctx, late, 30)
    expect(r.every((x) => x.at >= late)).toBe(true)
    expect(r.some((x) => x.title.startsWith('ChatGPT'))).toBe(false)
  })
  it('adds the Sunday digest, break plan and graduation reminders', () => {
    const st = fresh()
    st.settings = { ...st.settings, grad: toISO(addDays(today, 40)) }
    st.breakPlans = [{ label: 'Winter break', from: toISO(addDays(today, 10)), to: toISO(addDays(today, 40)), names: ['Notion Plus'], ids: [], saved: 10 }]
    const kinds = new Set(scheduleReminders(st, ctx, now, 60).map((x) => x.kind))
    for (const k of ['digest', 'breakStart', 'breakEnd', 'graduation']) expect(kinds.has(k as never)).toBe(true)
    const digest = scheduleReminders(st, ctx, now, 60).find((x) => x.kind === 'digest')!
    expect(digest.at.getDay()).toBe(0)
    expect(digest.at.getHours()).toBe(20)
  })
  it('respects the digest setting and custom reminder days', () => {
    const st = fresh()
    st.settings = { ...st.settings, digest: false, time: '18:30' }
    st.subs = st.subs.map((s) => (s.name === 'ChatGPT Plus' ? { ...s, reminders: [1] } : s))
    const r = scheduleReminders(st, ctx, now, 30)
    expect(r.some((x) => x.kind === 'digest')).toBe(false)
    const gpt = r.filter((x) => x.title.startsWith('ChatGPT Plus'))
    expect(gpt[0].title).toBe('ChatGPT Plus renews tomorrow')
    expect(gpt[0].at.getHours()).toBe(18)
  })
})

describe('in-app alerts', () => {
  it('shows trial, owe and charge alerts, and hides dismissed or snoozed ones', () => {
    const st = fresh()
    const a = inAppAlerts(st, ctx)
    expect(a.some((x) => x.kind === 'trial' && x.title.startsWith('Perplexity'))).toBe(true)
    expect(a.some((x) => x.kind === 'owe' && x.title.startsWith('You owe Sam'))).toBe(true)
    const trial = a.find((x) => x.kind === 'trial')!
    const hidden = hideAlert(st, trial.id, today)
    expect(inAppAlerts(hidden, ctx).some((x) => x.id === trial.id)).toBe(false)
    const snoozed = hideAlert(st, trial.id, today, 1)
    expect(inAppAlerts(snoozed, ctx).some((x) => x.id === trial.id)).toBe(false)
    expect(inAppAlerts(snoozed, { ...ctx, today: addDays(today, 1) }).some((x) => x.id === trial.id)).toBe(true)
  })
})

describe('push payload', async () => {
  const { toWire } = await import('./push')
  it('sends only id, time, title, body and a link, and hides amounts when asked', () => {
    const st = fresh()
    const list = scheduleReminders(st, ctx, now, 30)
    const w = toWire(list, false)
    expect(Object.keys(w[0]).sort()).toEqual(['at', 'body', 'id', 'title', 'url'])
    const hidden = toWire(list, true)
    expect(hidden.some((x) => /\d+\.\d\d|৳\d/.test(x.title + x.body))).toBe(false)
    const trial = hidden.find((x) => x.id.startsWith('trial:'))!
    expect(trial.body).toContain('•••')
    expect(trial.url).toMatch(/\/sub\/.+\/cancel$/)
  })
})
