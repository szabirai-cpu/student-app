import { EyeIcon, EyeOffIcon } from './Icons'
import { useLoaded } from '../state/AppStore'

export default function HeaderIcons() {
  const { state, updateSettings } = useLoaded()
  const hide = state.settings.hide
  return (
    <button className="ibtn" onClick={() => updateSettings({ hide: !hide })} aria-label={hide ? 'Show amounts' : 'Hide amounts'}>
      {hide ? <EyeOffIcon /> : <EyeIcon />}
    </button>
  )
}
