// App-wide state, loaded from and saved to the on-device database.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db, requestPersistentStorage } from '../lib/db'
import { today } from '../lib/dates'
import { demoState, freshState, type AppState, type OnboardingAnswers, type Settings } from '../lib/state'
import type { Subscription } from '../lib/types'

interface Store {
  ready: boolean
  state: AppState | null
  startDemo: () => Promise<void>
  startFresh: (answers: OnboardingAnswers) => Promise<void>
  saveSub: (s: Subscription) => Promise<void>
  deleteSub: (id: string) => Promise<void>
  updateSettings: (patch: Partial<Settings>) => Promise<void>
  deleteAll: () => Promise<void>
}

const Ctx = createContext<Store | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [state, setState] = useState<AppState | null>(null)

  useEffect(() => {
    let alive = true
    db.load()
      .then((s) => { if (alive) setState(s) })
      .catch((e) => console.error('Could not load saved data', e))
      .finally(() => { if (alive) setReady(true) })
    return () => { alive = false }
  }, [])

  const replace = useCallback(async (next: AppState) => {
    await db.replaceAll(next)
    setState(next)
    void requestPersistentStorage()
  }, [])

  const startDemo = useCallback(() => replace(demoState(today())), [replace])
  const startFresh = useCallback((a: OnboardingAnswers) => replace(freshState(a, today())), [replace])

  const saveSub = useCallback(async (s: Subscription) => {
    await db.putSub(s)
    setState((st) => st && { ...st, subs: st.subs.some((x) => x.id === s.id) ? st.subs.map((x) => (x.id === s.id ? s : x)) : [...st.subs, s] })
  }, [])

  const deleteSub = useCallback(async (id: string) => {
    await db.deleteSub(id)
    setState((st) => st && { ...st, subs: st.subs.filter((x) => x.id !== id) })
  }, [])

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    if (!state) return
    const next = { ...state, settings: { ...state.settings, ...patch } }
    await db.putMeta(next)
    setState(next)
  }, [state])

  const deleteAll = useCallback(async () => {
    await db.clearAll()
    setState(null)
  }, [])

  const value = useMemo(() => ({ ready, state, startDemo, startFresh, saveSub, deleteSub, updateSettings, deleteAll }), [ready, state, startDemo, startFresh, saveSub, deleteSub, updateSettings, deleteAll])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useApp must be used inside AppStoreProvider')
  return s
}
