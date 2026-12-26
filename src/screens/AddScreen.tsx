import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Screen from '../components/Screen'
import HeaderIcons from '../components/HeaderIcons'
import { Avatar, Tag } from '../components/ui'
import { PenIcon, ScanIcon, SearchIcon, SmsIcon } from '../components/Icons'
import { useLoaded } from '../state/AppStore'
import { CATALOG } from '../lib/catalog'
import { formatMoney } from '../lib/money'
import { isActive } from '../lib/subs'

export default function AddScreen() {
  const { state } = useLoaded()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const list = CATALOG.filter((c) => !needle || c.n.toLowerCase().includes(needle) || c.c.toLowerCase().includes(needle))
  const tracked = (n: string) => state.subs.some((s) => isActive(s) && s.name.toLowerCase().startsWith(n.toLowerCase().split(' ')[0]))

  return (
    <Screen title="Add a subscription" right={<HeaderIcons />}>
      <div className="grid3">
        <button className="tile" disabled title="Comes in step 10"><ScanIcon /><b>Scan a screenshot</b><span className="small muted">Coming later</span></button>
        <button className="tile" onClick={() => navigate('/add/sms')}><SmsIcon /><b>Paste a bank SMS</b><span className="small muted">Card or bKash alerts</span></button>
        <button className="tile" onClick={() => navigate('/add/new')}><PenIcon /><b>Add custom</b><span className="small muted">Anything not listed</span></button>
      </div>
      <label className="search"><SearchIcon /><input id="add-q" className="inp" placeholder={`Search ${CATALOG.length} services and bills`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search services" /></label>
      <p className="label">{needle ? 'Results' : 'Popular with students'}</p>
      <div className="card tight">
        {list.map((c) => (
          <button key={c.n} className="row" onClick={() => navigate(`/add/new?template=${encodeURIComponent(c.n)}`)}>
            <Avatar name={c.n} color={c.col} />
            <div className="grow"><div className="t">{c.n}</div><div className="s">{c.tip}</div>{tracked(c.n) && <div className="tags"><Tag>Already tracked</Tag></div>}</div>
            <span className="small muted num">{formatMoney(c.p, c.cur ?? 'USD')}{c.cy === 'year' ? '/yr' : '/mo'}</span>
          </button>
        ))}
        {list.length === 0 && <p className="empty">Not in the list. <button className="link" onClick={() => navigate('/add/new')}>Add it by hand</button></p>}
      </div>
    </Screen>
  )
}
