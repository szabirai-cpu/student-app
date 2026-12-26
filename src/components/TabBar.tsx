import { NavLink } from 'react-router-dom'
import { CalendarIcon, ChartIcon, ListIcon, MeIcon, PlusIcon } from './Icons'

const tabs = [
  { to: '/', label: 'Calendar', icon: <CalendarIcon /> },
  { to: '/subs', label: 'Subs', icon: <ListIcon /> },
  { to: '/add', label: 'Add', icon: <PlusIcon />, primary: true },
  { to: '/insights', label: 'Insights', icon: <ChartIcon /> },
  { to: '/me', label: 'Me', icon: <MeIcon /> },
]

export default function TabBar() {
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.to === '/'} className={({ isActive }) => (isActive ? 'tab on' : 'tab')} aria-label={t.label}>
          {t.primary ? <span className="plus">{t.icon}</span> : <>{t.icon}<span>{t.label}</span></>}
        </NavLink>
      ))}
    </nav>
  )
}
