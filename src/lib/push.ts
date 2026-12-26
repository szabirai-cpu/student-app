// Sends this phone's reminder schedule to the reminder server, so reminders arrive with the app closed.
// Only a push address and, per reminder, a time, a title and a short line are sent. See docs/push-setup.md.
import type { ScheduledReminder } from './reminders'

const URL_BASE = (import.meta.env.VITE_PUSH_URL as string | undefined)?.replace(/\/$/, '') ?? ''
const VAPID = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) ?? ''

/** True once the reminder server is set up for this build. */
export const pushConfigured = () => !!URL_BASE && !!VAPID

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4)
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

async function registration() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null
  return (await navigator.serviceWorker.getRegistration()) ?? null
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await registration()
  return reg ? reg.pushManager.getSubscription() : null
}

/** Subscribes this phone to pushes. Needs notification permission first. */
export async function subscribe(): Promise<PushSubscription | null> {
  if (!pushConfigured()) return null
  const reg = await registration()
  if (!reg) return null
  return (await reg.pushManager.getSubscription())
    ?? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID) })
}

/** What goes over the wire for each reminder. Amounts are left out when "Hide amounts" is on. */
export function toWire(list: ScheduledReminder[], hideAmounts: boolean) {
  const strip = (t: string) => (hideAmounts ? t.replace(/(?:[A-Z]{0,2}\$|[€£₹৳])\s?[\d,.]+/g, '•••') : t)
  return list.slice(0, 500).map((r) => ({
    id: r.id, at: r.at.toISOString(), title: strip(r.title), body: strip(r.body),
    url: r.subId && (r.kind === 'trial' || r.kind === 'cancelBy') ? `/sub/${r.subId}/cancel` : r.subId ? `/sub/${r.subId}` : '/notifications',
  }))
}

/** Replaces this phone's schedule on the server. Returns false when offline or not set up. */
export async function syncSchedule(list: ScheduledReminder[], hideAmounts: boolean): Promise<boolean> {
  if (!pushConfigured()) return false
  const sub = await currentSubscription()
  if (!sub) return false
  try {
    const res = await fetch(`${URL_BASE}/sync-reminders`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, reminders: toWire(list, hideAmounts) }),
    })
    return res.ok
  } catch {
    return false
  }
}

/** Unsubscribes and removes this phone and its reminders from the server. */
export async function forgetDevice(): Promise<void> {
  const sub = await currentSubscription()
  if (!sub) return
  if (pushConfigured()) {
    try { await fetch(`${URL_BASE}/sync-reminders`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }) } catch { /* offline: the server drops it when a push bounces */ }
  }
  try { await sub.unsubscribe() } catch { /* already gone */ }
}
