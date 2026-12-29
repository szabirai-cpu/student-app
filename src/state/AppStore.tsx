// App-wide state, loaded from and saved to the on-device database.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { db, requestPersistentStorage } from '../lib/db'
import { forgetDevice } from '../lib/push'
import { today } from '../lib/dates'
import { formatMoney, setActiveRates, type Currency } from '../lib/money'
import { demoState, freshState, type AppState, type OnboardingAnswers, type Settings } from '../lib/state'
import type { Ctx as LogicCtx } from '../lib/subs'
import type { Subscription } from '../lib/types'

export interface Toast { title: string; body?: string }

interface Store {
  ready: boolean
  state: AppState | null
  /** Applies a change to the whole state and saves it. */
  update: (fn: (s: AppState) => AppState) => Promise<void>
  startDemo: () => Promise<void>
  startFresh: (answers: OnboardingAnswers) => Promise<void>
  saveSub: (s: Subscription) => Promise<void>
  deleteSub: (id: string) => Promise<void>
  updateSettings: (patch: Partial<Settings>) => Promise<void>
  deleteAll: () => Promise<void>
  toast: Toast | null
  showToast: (title: string, body?: string) => void
}

const StoreCtx = createContext<Store | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [state, setState] = useState<AppState | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const stateRef = useRef<AppState | null>(null)
  stateRef.current = state
  // Every conversion in the app uses the saved live rates once there are any.
  setActiveRates(state?.rates?.values)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    let alive = true
    db.load()
      .then((s) => { if (alive) setState(s) })
      .catch((e) => console.error('Could not load saved data', e))
      .finally(() => { if (alive) setReady(true) })
    return () => { alive = false }
  }, [])

  const replace = useCallback(async (incoming: AppState) => {
    // Keep already-fetched exchange rates when switching to example data or starting fresh.
    const next = { ...incoming, rates: incoming.rates ?? stateRef.current?.rates ?? null }
    setState(next)
    await db.replaceAll(next)
    void requestPersistentStorage()
  }, [])

  const update = useCallback(async (fn: (s: AppState) => AppState) => {
    const cur = stateRef.current
    if (!cur) return
    const next = fn(cur)
    stateRef.current = next
    setState(next)
    await db.replaceAll(next)
  }, [])

  const showToast = useCallback((title: string, body?: string) => {
    setToast({ title, body })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 2800)
  }, [])

  const startDemo = useCallback(() => replace(demoState(today())), [replace])
  const startFresh = useCallback((a: OnboardingAnswers) => replace(freshState(a, today())), [replace])
  const saveSub = useCallback((s: Subscription) => update((st) => ({ ...st, subs: st.subs.some((x) => x.id === s.id) ? st.subs.map((x) => (x.id === s.id ? s : x)) : [...st.subs, s] })), [update])
  const deleteSub = useCallback((id: string) => update((st) => ({ ...st, subs: st.subs.filter((x) => x.id !== id) })), [update])
  const updateSettings = useCallback((patch: Partial<Settings>) => update((st) => ({ ...st, settings: { ...st.settings, ...patch } })), [update])
  const deleteAll = useCallback(async () => { await forgetDevice(); await db.clearAll(); stateRef.current = null; setState(null) }, [])

  const value = useMemo(() => ({ ready, state, update, startDemo, startFresh, saveSub, deleteSub, updateSettings, deleteAll, toast, showToast }),
    [ready, state, update, startDemo, startFresh, saveSub, deleteSub, updateSettings, deleteAll, toast, showToast])
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp(): Store {
  const s = useContext(StoreCtx)
  if (!s) throw new Error('useApp must be used inside AppStoreProvider')
  return s
}

/** For screens that only render once data has loaded. */
// eslint-disable-next-line react-refresh/only-export-components
export function useLoaded() {
  const store = useApp()
  const state = store.state!
  const now = today()
  const ctx: LogicCtx = { today: now, currency: state.settings.cur }
  const money = (v: number, cur: Currency = state.settings.cur) => formatMoney(v, cur, { hidden: state.settings.hide })
  return { ...store, state, now, ctx, money }
}
