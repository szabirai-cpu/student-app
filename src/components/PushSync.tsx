import { useEffect, useRef } from 'react'
import { useLoaded } from '../state/AppStore'
import { scheduleReminders } from '../lib/reminders'
import { pushConfigured, syncSchedule } from '../lib/push'

/** Keeps the server's copy of the reminder schedule up to date: on opening the app and a few seconds after any change. */
export default function PushSync() {
  const { state, ctx } = useLoaded()
  const timer = useRef<number | undefined>(undefined)
  const last = useRef('')
  useEffect(() => {
    if (!state.settings.push || !pushConfigured()) return
    const list = scheduleReminders(state, ctx, new Date(), 60)
    const key = JSON.stringify([state.settings.hide, list.map((r) => [r.id, r.at.getTime(), r.title, r.body])])
    if (key === last.current) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => { if (await syncSchedule(list, state.settings.hide)) last.current = key }, 3000)
    return () => window.clearTimeout(timer.current)
  }, [state, ctx])
  return null
}
