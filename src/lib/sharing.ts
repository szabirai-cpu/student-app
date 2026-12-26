// Splitting a subscription with friends, and groups. Pure state changes.
import { toISO } from './dates'
import { formatMoney } from './money'
import { periodKey, personAmount } from './subs'
import { newId, type AppState } from './state'
import type { Group, Split, Subscription } from './types'

const withSub = (st: AppState, id: string, fn: (s: Subscription) => Subscription): AppState =>
  ({ ...st, subs: st.subs.map((s) => (s.id === id ? fn(s) : s)) })
const withSplit = (st: AppState, id: string, fn: (sp: Split, s: Subscription) => Split | null): AppState =>
  withSub(st, id, (s) => (s.split ? { ...s, split: fn(s.split, s) } : s))
const pushFeed = (groups: Group[], id: string, m: string, today: Date): Group[] =>
  groups.map((g) => (g.id === id ? { ...g, feed: [{ t: toISO(today), m }, ...g.feed] } : g))

export const emptySplit = (): Split => ({ people: ['You'], mode: 'equal', amounts: {}, payer: 'You', rotate: false, group: '', paid: {} })

/** Starts splitting a sub with just you in it, so people can be added on the split screen. */
export const startSplit = (st: AppState, id: string): AppState => withSub(st, id, (s) => (s.split ? s : { ...s, split: emptySplit() }))
export const stopSplit = (st: AppState, id: string): AppState => withSub(st, id, (s) => ({ ...s, split: null }))

/** Toggles whether a person has paid for the current charge. Logs it to the group feed when marked paid. */
export function togglePaid(st: AppState, id: string, person: string, today: Date): { state: AppState; nowPaid: boolean } {
  const s = st.subs.find((x) => x.id === id)
  if (!s?.split) return { state: st, nowPaid: false }
  const k = periodKey(s, today)
  const cur = s.split.paid[k] ?? {}
  const nowPaid = !cur[person]
  let next = withSplit(st, id, (sp) => ({ ...sp, paid: { ...sp.paid, [k]: { ...cur, [person]: nowPaid } } }))
  if (nowPaid && s.split.group) next = { ...next, groups: pushFeed(next.groups, s.split.group, `${person} marked ${s.name.split(' ')[0]} as paid`, today) }
  return { state: next, nowPaid }
}

export const setSplitMode = (st: AppState, id: string, mode: Split['mode']) => withSplit(st, id, (sp) => ({ ...sp, mode }))
/** '__rotate' means the payer changes every month. */
export const setPayer = (st: AppState, id: string, payer: string) =>
  withSplit(st, id, (sp) => (payer === '__rotate' ? { ...sp, rotate: true } : { ...sp, rotate: false, payer }))
export const setAmount = (st: AppState, id: string, person: string, amount: number) =>
  withSplit(st, id, (sp) => ({ ...sp, amounts: { ...sp.amounts, [person]: amount } }))

export function addPerson(st: AppState, id: string, name: string): AppState {
  const n = name.trim()
  if (!n) return st
  return withSplit(st, id, (sp) => (sp.people.some((p) => p.toLowerCase() === n.toLowerCase()) ? sp : { ...sp, people: [...sp.people, n] }))
}
export function removePerson(st: AppState, id: string, name: string): AppState {
  if (name === 'You') return st
  return withSplit(st, id, (sp) => {
    const { [name]: _drop, ...amounts } = sp.amounts
    void _drop
    return { ...sp, people: sp.people.filter((p) => p !== name), amounts, payer: sp.payer === name ? 'You' : sp.payer }
  })
}

/** The message copied by Nudge. */
export function nudgeText(s: Subscription, person: string, handle: string, today: Date): string {
  const month = today.toLocaleDateString('en-US', { month: 'long' })
  return `Hey ${person}, your share of ${s.name} for ${month} is ${formatMoney(personAmount(s, person), s.cur)}.${handle ? ` You can send it to ${handle}.` : ''} Thanks!`
}

/** Creates a group, and links a sub to it (starting a split if needed). Returns the new group id. */
export function createGroup(st: AppState, name: string, people: string[], subId: string, today: Date): { state: AppState; id: string } {
  const id = 'g' + newId()
  const clean = people.map((p) => p.trim()).filter((p) => p && p !== 'You')
  const g: Group = { id, name: name.trim(), synced: false, members: [{ n: 'You', s: 'Owner' }, ...clean.map((n) => ({ n, s: 'Invited' }))], feed: [{ t: toISO(today), m: 'You created the group' }] }
  let next: AppState = { ...st, groups: [...st.groups, g] }
  const s = subId ? st.subs.find((x) => x.id === subId) : undefined
  if (s) {
    const all = ['You', ...clean]
    next = withSub(next, s.id, (x) => ({
      ...x, split: x.split ? { ...x.split, people: [...x.split.people, ...all.filter((p) => !x.split!.people.includes(p))], group: id } : { ...emptySplit(), people: all, group: id },
    }))
    next = { ...next, groups: pushFeed(next.groups, id, `${s.name} added to the group`, today) }
  }
  return { state: next, id }
}

export function addMember(st: AppState, groupId: string, name: string): AppState {
  const n = name.trim()
  if (!n) return st
  return { ...st, groups: st.groups.map((g) => (g.id === groupId && !g.members.some((m) => m.n.toLowerCase() === n.toLowerCase()) ? { ...g, members: [...g.members, { n, s: 'Invited' }] } : g)) }
}

/** Deletes a group. Its subs stay split, just without the group link. */
export const deleteGroup = (st: AppState, groupId: string): AppState => ({
  ...st,
  groups: st.groups.filter((g) => g.id !== groupId),
  subs: st.subs.map((s) => (s.split?.group === groupId ? { ...s, split: { ...s.split, group: '' } } : s)),
})

/** An invite link for a group. Syncing between phones arrives in a later step; for now this is a local link. */
export const inviteLink = (g: Group) => `https://subwise.app/join/${g.id}`

/** Joining by link makes a local copy of the group until syncing exists. */
export function joinGroup(st: AppState, link: string, today: Date): { state: AppState; id: string } | null {
  const m = link.trim().match(/\/join\/([\w-]+)/)
  if (!m) return null
  const existing = st.groups.find((g) => g.id === m[1])
  if (existing) return { state: st, id: existing.id }
  const id = m[1]
  const g: Group = { id, name: 'Joined group', synced: false, members: [{ n: 'You', s: 'Joined' }, { n: 'Owner', s: 'Owner' }], feed: [{ t: toISO(today), m: 'You joined the group' }] }
  return { state: { ...st, groups: [...st.groups, g] }, id }
}
