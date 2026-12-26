import { Navigate, Route, Routes } from 'react-router-dom'
import TabBar from './components/TabBar'
import CalendarScreen from './screens/CalendarScreen'
import SubsScreen from './screens/SubsScreen'
import AddScreen from './screens/AddScreen'
import InsightsScreen from './screens/InsightsScreen'
import MeScreen from './screens/MeScreen'
import WelcomeScreen from './screens/WelcomeScreen'
import SubDetail from './screens/SubDetail'
import SubForm from './screens/SubForm'
import ComingSoon from './screens/ComingSoon'
import CancelGuide from './screens/CancelGuide'
import TrialsScreen from './screens/TrialsScreen'
import StudentScreen from './screens/StudentScreen'
import BreakScreen from './screens/BreakScreen'
import AllowanceScreen from './screens/AllowanceScreen'
import { useApp } from './state/AppStore'

function Toast() {
  const { toast } = useApp()
  if (!toast) return null
  return <div className="toast" role="status"><b>{toast.title}</b>{toast.body && <span className="small muted">{toast.body}</span>}</div>
}

export default function App() {
  const { ready, state } = useApp()
  if (!ready) return <div className="app" aria-busy="true" />
  if (!state) return <div className="app"><main className="content"><WelcomeScreen /></main><Toast /></div>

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
          <Route path="/add/new" element={<SubForm />} />
          <Route path="/sub/:id" element={<SubDetail />} />
          <Route path="/sub/:id/edit" element={<SubForm />} />
          <Route path="/sub/:id/cancel" element={<CancelGuide />} />
          <Route path="/sub/:id/split" element={<ComingSoon title="Split" part={3} items={['Equal or custom amounts', 'Who has paid, Nudge, rotating payer', 'Groups and invites']} />} />
          <Route path="/trials" element={<TrialsScreen />} />
          <Route path="/student" element={<StudentScreen />} />
          <Route path="/break" element={<BreakScreen />} />
          <Route path="/allowance" element={<AllowanceScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <TabBar />
      <Toast />
    </div>
  )
}
