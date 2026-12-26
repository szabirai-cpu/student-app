import { Navigate, Route, Routes } from 'react-router-dom'
import TabBar from './components/TabBar'
import CalendarScreen from './screens/CalendarScreen'
import SubsScreen from './screens/SubsScreen'
import AddScreen from './screens/AddScreen'
import InsightsScreen from './screens/InsightsScreen'
import MeScreen from './screens/MeScreen'
import WelcomeScreen from './screens/WelcomeScreen'
import { useApp } from './state/AppStore'

export default function App() {
  const { ready, state } = useApp()
  if (!ready) return <div className="app" aria-busy="true" />
  if (!state) return <div className="app"><main className="content"><WelcomeScreen /></main></div>

  return (
    <div className="app">
      <main className="content">
        {state.mode === 'demo' && <p className="demo-banner">You’re looking at example data. Start fresh any time in Me.</p>}
        <Routes>
          <Route path="/" element={<CalendarScreen />} />
          <Route path="/subs" element={<SubsScreen />} />
          <Route path="/add" element={<AddScreen />} />
          <Route path="/insights" element={<InsightsScreen />} />
          <Route path="/me" element={<MeScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <TabBar />
    </div>
  )
}
