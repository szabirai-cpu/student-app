import { Navigate, Route, Routes } from 'react-router-dom'
import TabBar from './components/TabBar'
import CalendarScreen from './screens/CalendarScreen'
import SubsScreen from './screens/SubsScreen'
import AddScreen from './screens/AddScreen'
import InsightsScreen from './screens/InsightsScreen'
import MeScreen from './screens/MeScreen'

export default function App() {
  return (
    <div className="app">
      <main className="content">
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
