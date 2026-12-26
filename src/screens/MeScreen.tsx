import { useState } from 'react'
import Screen from '../components/Screen'
import { useApp } from '../state/AppStore'

export default function MeScreen() {
  const { state, startDemo, deleteAll, updateSettings } = useApp()
  const [confirm, setConfirm] = useState<'delete' | 'demo' | null>(null)
  if (!state) return null

  return (
    <Screen title="Me">
      <p className="small muted">Everything is saved on this device. No account.</p>
      <div className="card tight">
        <div className="row"><div className="grow"><div className="t">Hide amounts</div><div className="s">Blur every price and total</div></div>
          <button className={state.settings.hide ? 'toggle on' : 'toggle'} role="switch" aria-checked={state.settings.hide} aria-label="Hide amounts" onClick={() => updateSettings({ hide: !state.settings.hide })} />
        </div>
      </div>
      <p className="label">Your data</p>
      <div className="card tight">
        {state.mode === 'fresh' && <button className="row" onClick={() => setConfirm('demo')}><span className="grow t">Load example data</span></button>}
        {state.mode === 'demo' && <button className="row" onClick={deleteAll}><span className="grow"><span className="t">Start fresh</span><span className="s block">Clear the example data and set up your own</span></span></button>}
        <button className="row" onClick={() => setConfirm('delete')}><span className="grow t danger">Delete all data</span></button>
      </div>
      {confirm && (
        <div className="card stack" role="alertdialog" aria-label="Confirm">
          <p><b>{confirm === 'delete' ? 'Delete all data?' : 'Load example data?'}</b></p>
          <p className="small muted">{confirm === 'delete' ? 'Every subscription, group and setting on this device is removed. This can’t be undone.' : 'This replaces your subscriptions with the example set.'}</p>
          <div className="grid2">
            <button className="btn" onClick={() => setConfirm(null)}>Cancel</button>
            <button className="btn pri danger-bg" onClick={async () => { const c = confirm; setConfirm(null); if (c === 'delete') await deleteAll(); else await startDemo() }}>{confirm === 'delete' ? 'Delete everything' : 'Load examples'}</button>
          </div>
        </div>
      )}
      <p className="small muted">Currency, reminders, app lock and backup come in steps 4 to 7.</p>
    </Screen>
  )
}
