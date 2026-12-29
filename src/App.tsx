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
import CancelGuide from './screens/CancelGuide'
import TrialsScreen from './screens/TrialsScreen'
import StudentScreen from './screens/StudentScreen'
import BreakScreen from './screens/BreakScreen'
import AllowanceScreen from './screens/AllowanceScreen'
import SplitScreen from './screens/shared/SplitScreen'
import { GroupScreen, JoinScreen, NewGroupScreen } from './screens/shared/GroupScreens'
import { CheckinScreen, WorthScreen } from './screens/insights/CheckinScreens'
import { AuditScreen, GoalScreen, SummaryScreen, WrappedScreen } from './screens/insights/MoreScreens'
import SmsScreen from './screens/SmsScreen'
import { RemindersScreen } from './screens/MeScreen'
import { useApp } from './state/AppStore'
import { useEffect } from 'react'
import PushSync from './components/PushSync'
import RatesSync from './components/RatesSync'
import RatesScreen from './screens/RatesScreen'
import StartupAlert from './components/StartupAlert'
import NotificationsScreen from './screens/NotificationsScreen'
import ReminderCheckScreen from './screens/ReminderCheckScreen'
import InstallScreen from './screens/InstallScreen'

function Toast() {
  const { toast } = useApp()
  if (!toast) return null
  return <div className="toast" role="status"><b>{toast.title}</b>{toast.body && <span className="small muted">{toast.body}</span>}</div>
}

export default function App() {
  const { ready, state } = useApp()
  const theme = state?.settings.theme ?? 'system'
  useEffect(() => {
    const r = document.documentElement
    if (theme === 'system') r.removeAttribute('data-theme')
    else r.setAttribute('data-theme', theme)
  }, [theme])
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
          <Route path="/sub/:id/split" element={<SplitScreen />} />
          <Route path="/trials" element={<TrialsScreen />} />
          <Route path="/student" element={<StudentScreen />} />
          <Route path="/break" element={<BreakScreen />} />
          <Route path="/allowance" element={<AllowanceScreen />} />
          <Route path="/add/sms" element={<SmsScreen />} />
          <Route path="/group/new" element={<NewGroupScreen />} />
          <Route path="/group/join" element={<JoinScreen />} />
          <Route path="/group/:id" element={<GroupScreen />} />
          <Route path="/checkin" element={<CheckinScreen />} />
          <Route path="/worth" element={<WorthScreen />} />
          <Route path="/goal" element={<GoalScreen />} />
          <Route path="/wrapped" element={<WrappedScreen />} />
          <Route path="/audit" element={<AuditScreen />} />
          <Route path="/summary" element={<SummaryScreen />} />
          <Route path="/me/reminders" element={<RemindersScreen />} />
          <Route path="/notifications" element={<NotificationsScreen />} />
          <Route path="/me/reminder-check" element={<ReminderCheckScreen />} />
          <Route path="/me/rates" element={<RatesScreen />} />
          <Route path="/install" element={<InstallScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <TabBar />
      <StartupAlert />
      <PushSync />
      <RatesSync />
      <Toast />
    </div>
  )
}
