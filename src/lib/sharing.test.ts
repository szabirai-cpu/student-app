import { describe, expect, it } from 'vitest'
import { addMember, addPerson, createGroup, deleteGroup, joinGroup, nudgeText, removePerson, setPayer, startSplit, stopSplit, togglePaid } from './sharing'
import { byCategory, hikesThisYear, next12Months, setUsage, summaryText, worthList, wrapped } from './insights'
import { demoState } from './state'
import { balances, payerFor, periodKey } from './subs'
import { parseISO, toYM } from './dates'

const today = new Date(2026, 11, 26)
const ctx = { today, currency: 'USD' as const }
const fresh = () => demoState(today)
const byName = (st: ReturnType<typeof fresh>, n: string) => st.subs.find((s) => s.name === n)!

describe('splitting', () => {
  it('marking Priya paid clears what she owes and logs it to the group', () => {
    const st = fresh()
    const nf = byName(st, 'Netflix Premium')
    expect(balances(st.subs, ctx).owedToYou.map((d) => d.person)).toContain('Priya')
    const r = togglePaid(st, nf.id, 'Priya', today)
    expect(r.nowPaid).toBe(true)
    expect(balances(r.state.subs, ctx).owedToYou.map((d) => d.person)).not.toContain('Priya')
    expect(r.state.groups.find((g) => g.id === 'flat3b')!.feed[0].m).toBe('Priya marked Netflix as paid')
    const undo = togglePaid(r.state, nf.id, 'Priya', today)
    expect(undo.nowPaid).toBe(false)
  })
  it('adds and removes people, rotates the payer, and stops splitting', () => {
    const base = fresh()
    const id = byName(base, 'ChatGPT Plus').id
    let st = startSplit(base, id)
    st = addPerson(st, id, 'Ava'); st = addPerson(st, id, 'ava'); st = addPerson(st, id, 'Ken')
    expect(byName(st, 'ChatGPT Plus').split!.people).toEqual(['You', 'Ava', 'Ken'])
    st = setPayer(st, id, 'Ken')
    st = removePerson(st, id, 'Ken')
    expect(byName(st, 'ChatGPT Plus').split!.payer).toBe('You')
    st = setPayer(st, id, '__rotate')
    const s = byName(st, 'ChatGPT Plus')
    expect(s.split!.rotate).toBe(true)
    expect(['You', 'Ava']).toContain(payerFor(s, parseISO(periodKey(s, today))))
    expect(byName(stopSplit(st, id), 'ChatGPT Plus').split).toBeNull()
  })
  it('writes a nudge with the payment handle', () => {
    const nf = byName(fresh(), 'Netflix Premium')
    expect(nudgeText(nf, 'Priya', 'bKash 017', today)).toBe('Hey Priya, your share of Netflix Premium for December is $5.75. You can send it to bKash 017. Thanks!')
  })
})

describe('groups', () => {
  it('creates a group for one sub and splits it', () => {
    const st = fresh()
    const gpt = byName(st, 'ChatGPT Plus')
    const r = createGroup(st, 'GPT crew', ['Ava', 'Ken', ''], gpt.id, today)
    const g = r.state.groups.find((x) => x.id === r.id)!
    expect(g.members.map((m) => m.n)).toEqual(['You', 'Ava', 'Ken'])
    expect(byName(r.state, 'ChatGPT Plus').split).toMatchObject({ people: ['You', 'Ava', 'Ken'], group: r.id })
    const more = addMember(r.state, r.id, 'Zed')
    expect(more.groups.find((x) => x.id === r.id)!.members).toHaveLength(4)
    const del = deleteGroup(more, r.id)
    expect(del.groups.find((x) => x.id === r.id)).toBeUndefined()
    expect(byName(del, 'ChatGPT Plus').split!.group).toBe('')
  })
  it('joins only with a real invite link', () => {
    expect(joinGroup(fresh(), 'hello', today)).toBeNull()
    const r = joinGroup(fresh(), 'https://subwise.app/join/gabc', today)!
    expect(r.state.groups.some((g) => g.id === 'gabc')).toBe(true)
  })
})

describe('insights', () => {
  it('computes months, categories, hikes and worth-it order', () => {
    const st = fresh()
    const m = next12Months(st.subs, ctx)
    expect(m.months).toHaveLength(12)
    expect(m.heaviest.value).toBe(Math.max(...m.months.map((x) => x.value)))
    const cats = byCategory(st.subs, ctx)
    expect(cats[0][1]).toBeGreaterThanOrEqual(cats[cats.length - 1][1])
    expect(hikesThisYear(st.subs, ctx).list.length).toBeGreaterThan(0)
    expect(worthList(st.subs, ctx)[0].verdict?.level).toBe('bad')
  })
  it('records a check-in answer for this month', () => {
    const st = fresh()
    const next = setUsage(st, byName(st, 'ChatGPT Plus').id, 'no', today)
    expect(byName(next, 'ChatGPT Plus').usage![toYM(today)]).toBe('no')
  })
  it('builds Wrapped and the summary', () => {
    const st = fresh()
    const w = wrapped(st, ctx)
    expect(w.total).toBeGreaterThan(0)
    expect(w.top).toBeDefined()
    expect(w.splitSaved).toBeGreaterThan(0)
    expect(w.preview).toBe(false)
    const t = summaryText(st, ctx, (v) => `$${v.toFixed(2)}`)
    expect(t).toContain('I pay $')
    expect(t).toContain('Trials running: Perplexity Pro, Canva Pro.')
  })
})
