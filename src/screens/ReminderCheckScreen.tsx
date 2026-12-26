import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sheet, Tag } from '../components/ui'
import { CheckRow, BrandFix } from './Onboarding'
import { useLoaded } from '../state/AppStore'
import { askPermission, notifyStatus, showNow } from '../lib/notify'

export default function ReminderCheckScreen() {
  const { state, updateSettings, showToast } = useLoaded()
  const navigate = useNavigate()
  const [status, setStatus] = useState(notifyStatus)
  const st = state.settings
  const allow = async () => {
    const p = await askPermission()
    setStatus(notifyStatus())
    if (p === 'granted') { await updateSettings({ checks: { ...st.checks, notif: true } }); showToast('Notifications allowed') }
    else if (p === 'denied') showToast('Notifications are blocked', 'Turn them on in your browser’s site settings')
  }
  const test = async () => {
    const ok = await showNow('Test reminder', 'Reminders are working on this phone.', '/notifications', 'test')
    showToast(ok ? 'Test reminder sent' : 'Couldn’t send it', ok ? 'Check your notifications' : 'Allow notifications first')
  }

  return (
    <Sheet title="Reminder check">
      <p className="muted">Reminders are the main reason to use Subwise, so make sure your phone lets them through.</p>
      {status.needsInstall && (
        <button className="alert trial" onClick={() => navigate('/install')}>
          <div className="grow"><b>Add Subwise to your Home Screen first</b><p className="small">On iPhone, reminders only work when the app is opened from the Home Screen. It takes 10 seconds.</p></div>
        </button>
      )}
      <div className="card tight">
        {!status.supported
          ? <div className="row"><div className="grow"><div className="t">Notifications</div><div className="s">This browser can’t show notifications. Try Chrome on Android, or Safari from the Home Screen on iPhone.</div></div><Tag kind="bad">Not available</Tag></div>
          : status.permission === 'denied'
            ? <div className="row"><div className="grow"><div className="t">Notifications</div><div className="s">Blocked. Open the site settings (the icon left of the address, or Settings › Notifications on iPhone) and allow them.</div></div><Tag kind="bad">Blocked</Tag></div>
            : <CheckRow title="Notifications" sub={status.permission === 'granted' ? undefined : 'Needed for reminders'} ok={status.permission === 'granted'} onFix={allow} />}
        <CheckRow title="Battery saver" sub="Some phones stop background apps" ok={st.checks.battery} onFix={() => updateSettings({ checks: { ...st.checks, battery: true } })} fixLabel="Fix" />
        <div className="row"><div className="grow"><div className="t">Test reminder</div><div className="s">Sends one now so you can see it</div></div><button className="btn sm soft" onClick={test} disabled={status.permission !== 'granted'}>Send test</button></div>
        <div className="row"><div className="grow"><div className="t">Reminders with the app closed</div><div className="s">Needs the reminder server, which is set up in the next part of this step. Until then, alerts show when you open the app.</div></div><Tag>Coming</Tag></div>
      </div>
      {!st.checks.battery && <BrandFix brand={st.brand} onBrand={(b) => updateSettings({ brand: b })} onDone={() => updateSettings({ checks: { ...st.checks, battery: true } })} />}
    </Sheet>
  )
}
