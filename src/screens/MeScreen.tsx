import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Screen from '../components/Screen'
import HeaderIcons from '../components/HeaderIcons'
import { Row, Seg, Sheet, Tag, Toggle } from '../components/ui'
import { notifyStatus } from '../lib/notify'
import { inAppAlerts } from '../lib/reminders'
import { ReminderChips } from './Onboarding'
import { useLoaded } from '../state/AppStore'
import { addDays, fmtShort, parseISO } from '../lib/dates'
import { CURRENCIES, CURRENCY_NAME, type Currency } from '../lib/money'
import { inTrial, needsCheckin, studentSavings } from '../lib/subs'
import { remText } from '../lib/format'
import type { Settings } from '../lib/state'

export default function MeScreen() {
  const { state, now, ctx, money, updateSettings, startDemo, deleteAll } = useLoaded()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState<'delete' | 'demo' | 'fresh' | null>(null)
  const st = state.settings
  const toAnswer = needsCheckin(state.subs, now).length
  const ns = notifyStatus()
  const checkOk = ns.permission === 'granted' && st.checks.battery && !ns.needsInstall
  const checkSub = ns.needsInstall ? 'Add to Home Screen first' : ns.permission !== 'granted' ? 'Allow notifications' : !st.checks.battery ? 'Check battery saver' : 'Everything allowed'
  const alerts = inAppAlerts(state, ctx).length

  return (
    <Screen title="Me" right={<HeaderIcons />}>
      <p className="small muted">Everything is saved on this device. No account.</p>
      <p className="label">Money</p>
      <div className="card tight">
        <label className="row"><div className="grow"><div className="t">Currency</div><div className="s">Totals convert to this</div></div>
          <select id="me-cur" className="inp auto" value={st.cur} onChange={(e) => updateSettings({ cur: e.target.value as Currency })}>{CURRENCIES.map((c) => <option key={c} value={c}>{c} · {CURRENCY_NAME[c]}</option>)}</select></label>
        <Row title="Exchange rates" sub={state.rates ? `Live · updated ${new Date(state.rates.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : 'Sample rates until you’re online'} onClick={() => navigate('/me/rates')} chevron />
        <Row title="Monthly allowance" sub="Edit, per-semester view, cap alert" right={<span className="small muted">{st.allowance ? money(st.allowance) : 'Not set'}</span>} onClick={() => navigate('/allowance')} chevron />
        <label className="row wrap"><div className="grow"><div className="t">Your payment handle</div><div className="s">Added to nudge messages (bKash, UPI, PayPal…)</div></div>
          <input id="me-pay" className="inp date" placeholder="bKash 01…" defaultValue={st.payHandle} onBlur={(e) => updateSettings({ payHandle: e.target.value.trim() })} /></label>
      </div>
      <p className="label">Reminders</p>
      <div className="card tight">
        <Row title="Reminder check" sub={checkSub} right={<Tag kind={checkOk ? 'good' : 'bad'}>{checkOk ? 'OK' : 'Fix'}</Tag>} onClick={() => navigate('/me/reminder-check')} chevron />
        <Row title="Notifications" sub="What needs your attention today" right={<span className="small muted">{alerts} now</span>} onClick={() => navigate('/notifications')} chevron />
        <Row title="Default reminders" sub={`${remText(st.rem)} · ${st.time}`} onClick={() => navigate('/me/reminders')} chevron />
        <Row title="Sunday digest" sub="This week’s charges, Sundays 8 PM" right={<Toggle on={st.digest} onChange={(v) => updateSettings({ digest: v })} label="Sunday digest" />} />
      </div>
      <p className="label">Student tools</p>
      <div className="card tight">
        <Row title="Break planner" sub="Pause subs over breaks and exams" right={st.termEnd && st.termStart ? <span className="small muted">{fmtShort(addDays(parseISO(st.termEnd), 1))} – {fmtShort(addDays(parseISO(st.termStart), -1))}</span> : undefined} onClick={() => navigate('/break')} chevron />
        <Row title="Student plans" right={<span className="small muted">Save {money(studentSavings(state.subs, ctx))}/yr</span>} onClick={() => navigate('/student')} chevron />
        <Row title="Trials board" right={<span className="small muted">{state.subs.filter((s) => inTrial(s, now)).length} active</span>} onClick={() => navigate('/trials')} chevron />
        <Row title="Monthly check-in" sub="Are you using what you pay for?" right={<span className="small muted">{toAnswer ? `${toAnswer} to answer` : 'Done'}</span>} onClick={() => navigate('/checkin')} chevron />
      </div>
      {!ns.standalone && <><p className="label">Install</p><div className="card tight"><Row title="Install Subwise" sub={ns.ios ? 'Add to Home Screen, needed for reminders on iPhone' : 'Put it on your Home Screen'} onClick={() => navigate('/install')} chevron /></div></>}
      <p className="label">Privacy and look</p>
      <div className="card tight">
        <Row title="Hide amounts" sub="Blur every price and total" right={<Toggle on={st.hide} onChange={(v) => updateSettings({ hide: v })} label="Hide amounts" />} />
        <div className="row wrap"><div className="grow t">Theme</div><Seg<Settings['theme']> value={st.theme} label="Theme" onChange={(v) => updateSettings({ theme: v })} options={[['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']]} /></div>
      </div>
      <p className="label">Your data</p>
      <div className="card tight">
        {state.mode === 'demo'
          ? <Row title="Start fresh" sub="Clear the example data and set up your own" onClick={() => setConfirm('fresh')} chevron />
          : <Row title="Load example data" sub="Replace your data with the example set" onClick={() => setConfirm('demo')} chevron />}
        <button className="row" onClick={() => setConfirm('delete')}><span className="grow t danger">Delete all data</span></button>
      </div>
      {confirm && (
        <div className="card stack" role="alertdialog" aria-label="Confirm">
          <p><b>{confirm === 'delete' ? 'Delete all data?' : confirm === 'fresh' ? 'Start fresh?' : 'Load example data?'}</b></p>
          <p className="small muted">{confirm === 'delete' ? 'Every subscription, group and setting on this device is removed. This can’t be undone.' : confirm === 'fresh' ? 'The example data is cleared and you set up your own.' : 'This replaces your subscriptions with the example set.'}</p>
          <div className="grid2">
            <button className="btn" onClick={() => setConfirm(null)}>Cancel</button>
            <button className="btn pri danger-bg" onClick={async () => { const c = confirm; setConfirm(null); if (c === 'demo') await startDemo(); else await deleteAll() }}>{confirm === 'delete' ? 'Delete everything' : confirm === 'fresh' ? 'Start fresh' : 'Load examples'}</button>
          </div>
        </div>
      )}
      <p className="label">Coming in later steps</p>
      <div className="card tight">
        <Row title="Backup, restore and calendar export" />
        <Row title="App lock with fingerprint or PIN" />
      </div>
      <p className="small muted center">Subwise · your subscriptions stay on this device</p>
    </Screen>
  )
}

export function RemindersScreen() {
  const { state, updateSettings } = useLoaded()
  const st = state.settings
  return (
    <Sheet title="Default reminders">
      <ReminderChips value={st.rem} onChange={(rem) => updateSettings({ rem })} />
      <label className="field"><span>At</span><input id="rem-time" type="time" className="inp short" value={st.time} onChange={(e) => updateSettings({ time: e.target.value })} /></label>
      <p className="small muted">New subscriptions use these. You can change them for each subscription.</p>
    </Sheet>
  )
}
