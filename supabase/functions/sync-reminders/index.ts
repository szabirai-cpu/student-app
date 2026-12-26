// Called by the app whenever its reminder schedule changes.
// POST   { subscription, timeZone, reminders: [{ id, at, title, body, url }] } replaces this phone's future reminders.
// DELETE { endpoint } forgets this phone and all its reminders (used by "Delete all data" and turning push off).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { cors, json } from '../_shared/cors.ts'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const MAX = 500

interface Incoming { id: string; at: string; title: string; body?: string; url?: string }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const payload = await req.json()

    if (req.method === 'DELETE') {
      const endpoint = String(payload?.endpoint ?? '')
      if (!endpoint.startsWith('https://')) return json({ error: 'endpoint required' }, 400)
      const { error } = await db.from('push_devices').delete().eq('endpoint', endpoint)
      if (error) throw error
      return json({ ok: true })
    }

    if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)
    const sub = payload?.subscription
    const endpoint = String(sub?.endpoint ?? '')
    const p256dh = String(sub?.keys?.p256dh ?? '')
    const auth = String(sub?.keys?.auth ?? '')
    if (!endpoint.startsWith('https://') || !p256dh || !auth) return json({ error: 'push subscription required' }, 400)

    const list: Incoming[] = Array.isArray(payload?.reminders) ? payload.reminders.slice(0, MAX) : []
    const now = Date.now()
    const rows = list
      .filter((r) => typeof r.id === 'string' && typeof r.title === 'string' && !Number.isNaN(Date.parse(r.at)) && Date.parse(r.at) > now - 60_000)
      .map((r) => ({ id: r.id.slice(0, 200), send_at: new Date(r.at).toISOString(), title: r.title.slice(0, 120), body: String(r.body ?? '').slice(0, 240), url: String(r.url ?? '/notifications').slice(0, 200) }))

    const { data: device, error: upErr } = await db.from('push_devices')
      .upsert({ endpoint, p256dh, auth, time_zone: String(payload?.timeZone ?? '').slice(0, 60) || null, last_seen: new Date().toISOString() }, { onConflict: 'endpoint' })
      .select('id').single()
    if (upErr) throw upErr

    // Replace the unsent future schedule; keep what was already sent so nothing goes out twice.
    const { data: sent, error: sentErr } = await db.from('push_reminders').select('id').eq('device_id', device.id).not('sent_at', 'is', null)
    if (sentErr) throw sentErr
    const already = new Set((sent ?? []).map((r) => r.id))
    const { error: delErr } = await db.from('push_reminders').delete().eq('device_id', device.id).is('sent_at', null)
    if (delErr) throw delErr
    const fresh = rows.filter((r) => !already.has(r.id)).map((r) => ({ ...r, device_id: device.id }))
    if (fresh.length) {
      const { error: insErr } = await db.from('push_reminders').insert(fresh)
      if (insErr) throw insErr
    }
    return json({ ok: true, scheduled: fresh.length })
  } catch (e) {
    console.error(e)
    return json({ error: 'server error' }, 500)
  }
})
