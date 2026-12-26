import { useNavigate } from 'react-router-dom'
import { Sheet } from '../components/ui'
import { useLoaded } from '../state/AppStore'
import { fmtDay } from '../lib/dates'
import { hideAlert, inAppAlerts, scheduleReminders, type InAppAlert } from '../lib/reminders'
import { keepTrial } from '../lib/actions'
import { togglePaid } from '../lib/sharing'
import { askPermission, notifyStatus, showNow } from '../lib/notify'

const LABEL: Record<InAppAlert['kind'], string> = { trial: 'Free trial', charge: 'Renewal', cancelBy: 'Cancel reminder', owe: 'Shared', digest: 'This week', group: 'Group' }

export default function NotificationsScreen() {
  const { state, now, ctx, update, showToast } = useLoaded()
  const navigate = useNavigate()
  const alerts = inAppAlerts(state, ctx)
  const upcoming = scheduleReminders(state, ctx, new Date(), 30).slice(0, 8)
  const hide = (id: string, days?: number) => update((st) => hideAlert(st, id, now, days))

  const test = async () => {
    let perm = notifyStatus().permission
    if (perm === 'default') perm = await askPermission()
    const first = upcoming[0]
    const title = first ? first.title : 'Test reminder'
    const body = first ? first.body : 'Reminders are working on this phone.'
    if (perm === 'granted' && await showNow(title, body, '/notifications', 'test')) return showToast('Test reminder sent', 'Check your notifications')
    showToast(title, perm === 'denied' ? 'Notifications are blocked. Open Reminder check in Me to fix it.' : body)
  }

  return (
    <Sheet title="Notifications">
      <p className="small muted">What needs your attention today. These also show here if a reminder doesn’t reach your phone.</p>
      {alerts.map((a) => (
        <div key={a.id} className="card stack">
          <div className="split"><span className="label">{LABEL[a.kind]}</span><button className="link small" onClick={() => hide(a.id)}>Dismiss</button></div>
          <b>{a.title}</b>
          <p className="small muted">{a.body}</p>
          <div className="chips">
            {a.kind === 'trial' && a.subId && (<>
              <button className="btn sm pri" onClick={() => navigate(`/sub/${a.subId}/cancel`)}>Cancel now</button>
              <button className="btn sm" onClick={async () => { await update((st) => keepTrial(st, a.subId!, now)); showToast('Kept it', 'It moves to your regular subscriptions') }}>Keep it</button>
            </>)}
            {(a.kind === 'charge' || a.kind === 'cancelBy') && a.subId && (<>
              <button className="btn sm" onClick={async () => { await hide(a.id, 1); showToast('Snoozed', 'We’ll show it again tomorrow') }}>Snooze 1 day</button>
              <button className="btn sm" onClick={() => navigate(a.kind === 'cancelBy' ? `/sub/${a.subId}/cancel` : `/sub/${a.subId}`)}>Open</button>
            </>)}
            {a.kind === 'owe' && a.subId && <button className="btn sm pri" onClick={async () => { await update((st) => togglePaid(st, a.subId!, 'You', now).state); showToast('Marked as paid') }}>Mark paid</button>}
          </div>
        </div>
      ))}
      {alerts.length === 0 && <div className="card empty">You’re all caught up.</div>}
      <p className="label">Coming up</p>
      <div className="card tight">
        {upcoming.map((r) => (
          <div key={r.id} className="row"><div className="grow"><div className="t small">{r.title}</div><div className="s">{r.body}</div></div><div className="r small muted">{fmtDay(r.at)}<br />{r.at.toTimeString().slice(0, 5)}</div></div>
        ))}
        {upcoming.length === 0 && <p className="empty small">No reminders in the next 30 days.</p>}
      </div>
      <button className="btn soft block" onClick={test}>Send a test reminder</button>
      <button className="btn block" onClick={() => navigate('/me/reminder-check')}>Reminder check</button>
    </Sheet>
  )
}
