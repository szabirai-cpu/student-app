// Runs every 5 minutes (see docs/push-setup.md). Sends every reminder whose time has come.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com', Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!)

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return new Response('forbidden', { status: 403 })

  // Skip reminders more than a day late: a "renews today" alert a week later only confuses.
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  const { data, error } = await db.from('push_reminders')
    .select('id, device_id, title, body, url, push_devices(endpoint, p256dh, auth)')
    .is('sent_at', null).lte('send_at', new Date().toISOString()).gte('send_at', since)
    .order('send_at').limit(500)
  if (error) { console.error(error); return new Response('error', { status: 500 }) }

  let sent = 0, gone = 0
  for (const r of data ?? []) {
    const d = r.push_devices as unknown as { endpoint: string; p256dh: string; auth: string } | null
    if (!d) continue
    try {
      await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
        JSON.stringify({ id: r.id, title: r.title, body: r.body, url: r.url }), { TTL: 6 * 3600, urgency: 'high' })
      sent++
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode
      // 404/410: the phone unsubscribed or the app was removed. Forget it.
      if (code === 404 || code === 410) { await db.from('push_devices').delete().eq('id', r.device_id); gone++; continue }
      console.error('push failed', code)
    }
    await db.from('push_reminders').update({ sent_at: new Date().toISOString() }).eq('device_id', r.device_id).eq('id', r.id)
  }
  await db.rpc('push_cleanup')
  return new Response(JSON.stringify({ sent, gone }), { headers: { 'Content-Type': 'application/json' } })
})
