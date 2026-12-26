import { useNavigate } from 'react-router-dom'
import { BellIcon, EyeIcon, EyeOffIcon } from './Icons'
import { useLoaded } from '../state/AppStore'
import { inAppAlerts } from '../lib/reminders'

export default function HeaderIcons() {
  const { state, ctx, updateSettings } = useLoaded()
  const navigate = useNavigate()
  const hide = state.settings.hide
  const n = inAppAlerts(state, ctx).length
  return (
    <span className="inline">
      <button className="ibtn" onClick={() => updateSettings({ hide: !hide })} aria-label={hide ? 'Show amounts' : 'Hide amounts'}>
        {hide ? <EyeOffIcon /> : <EyeIcon />}
      </button>
      <button className="ibtn bell" onClick={() => navigate('/notifications')} aria-label={n ? `Notifications, ${n} new` : 'Notifications'}>
        <BellIcon />{n > 0 && <span className="badge" aria-hidden="true">{n > 9 ? '9+' : n}</span>}
      </button>
    </span>
  )
}
