import { useEffect } from 'react'
import { useLoaded } from '../state/AppStore'
import { inAppAlerts } from '../lib/reminders'

/** Once per visit, flags the most urgent alert, as a backup in case a reminder didn't reach the phone. */
export default function StartupAlert() {
  const { state, ctx, showToast } = useLoaded()
  useEffect(() => {
    if (sessionStorage.getItem('subwise.alerted')) return
    sessionStorage.setItem('subwise.alerted', '1')
    const urgent = inAppAlerts(state, ctx).filter((a) => a.kind === 'trial' || a.kind === 'cancelBy')
    if (urgent.length) showToast(urgent[0].title, urgent.length > 1 ? `And ${urgent.length - 1} more. Tap the bell to see them.` : urgent[0].body)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
