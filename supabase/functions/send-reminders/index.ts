// Supabase Edge Function: checks due push reminders and sends Web Push notifications.
// Deploy with: supabase functions deploy send-reminders
// Set secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (e.g. mailto:you@example.com)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

Deno.serve(async () => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const vapidPublic = Deno.env.get('VAPID_PUBLIC_KEY') ?? ''
  const vapidPrivate = Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
  const vapidSubject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:dayloop@example.com'

  if (!supabaseUrl || !serviceRoleKey || !vapidPublic || !vapidPrivate) {
    return new Response(JSON.stringify({ error: 'Missing required secrets' }), { status: 500 })
  }

  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate)
  const supabase = createClient(supabaseUrl, serviceRoleKey)

  const nowIso = new Date().toISOString()
  const { data: reminders } = await supabase
    .from('reminders')
    .select('id, user_id, title, last_sent_at, snoozed_until')
    .eq('active', true)
    .eq('channel', 'push')

  let sent = 0
  for (const r of reminders ?? []) {
    if (r.snoozed_until && r.snoozed_until > nowIso) continue
    const { data: subs } = await supabase
      .from('push_subscriptions')
      .select('endpoint, p256dh, auth')
      .eq('user_id', r.user_id)

    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: 'DayLoop', body: r.title, url: '/dayloop/' })
        )
        sent += 1
      } catch (err) {
        console.error('Push failed for endpoint', s.endpoint, err)
      }
    }
    await supabase.from('reminders').update({ last_sent_at: nowIso }).eq('id', r.id)
  }

  return new Response(JSON.stringify({ ok: true, sent }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
