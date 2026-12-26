import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Screen from '../components/Screen'
import HeaderIcons from '../components/HeaderIcons'
import SubRow from '../components/SubRow'
import { Chip, Seg } from '../components/ui'
import { SearchIcon } from '../components/Icons'
import { useLoaded } from '../state/AppStore'
import { addDays, fmtShort, parseISO } from '../lib/dates'
import { balances, inTrial, isActive, isCounted, monthlyFull, nextCharge, studentOffer, studentSavings, totalMonthlyFull, totalMonthlyYours, usageVerdict } from '../lib/subs'
import type { Subscription } from '../lib/types'

const FILTERS = [['all', 'Active'], ['trials', 'Trials'], ['shared', 'Shared'], ['student', 'Student deals'], ['unused', 'Unused'], ['bills', 'Bills'], ['ended', 'Ended']] as const
type Filter = typeof FILTERS[number][0]

export default function SubsScreen() {
  const { state, now, ctx, money } = useLoaded()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const seg = params.get('seg') === 'shared' ? 'shared' : 'all'
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<'next' | 'price' | 'name'>('next')
  const subs = state.subs
  const sharedSubs = subs.filter((s) => s.split && isActive(s))

  const match = (s: Subscription) => {
    switch (filter) {
      case 'all': return isActive(s)
      case 'trials': return inTrial(s, now)
      case 'shared': return !!s.split && isActive(s)
      case 'student': return !!studentOffer(s, ctx) || !!s.onStudent
      case 'unused': return isCounted(s, now) && usageVerdict(s)?.level === 'bad'
      case 'bills': return s.cat === 'Bills' && isActive(s)
      case 'ended': return !isActive(s)
    }
  }
  const needle = q.trim().toLowerCase()
  const far = addDays(now, 100000).getTime()
  const list = subs
    .filter((s) => !needle || s.name.toLowerCase().includes(needle) || s.cat.toLowerCase().includes(needle) || String(s.price).includes(needle) || (s.notes ?? '').toLowerCase().includes(needle))
    .filter(match)
    .sort(sort === 'price' ? (a, b) => monthlyFull(b, ctx) - monthlyFull(a, ctx) : sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : (a, b) => (nextCharge(a, now)?.getTime() ?? far) - (nextCharge(b, now)?.getTime() ?? far))
  const full = totalMonthlyFull(subs, ctx)
  const st = state.settings

  return (
    <Screen title="Subscriptions" right={<HeaderIcons />}>
      <Seg label="Subscriptions" value={seg} onChange={(v) => setParams(v === 'shared' ? { seg: 'shared' } : {})} options={[['all', `All · ${subs.filter(isActive).length}`], ['shared', `Shared · ${sharedSubs.length}`]]} />
      {seg === 'shared' ? <SharedPreview /> : (<>
        <div className="grid2">
          <div className="statcard"><span className="label">Per month</span><span className="big">{money(full)}</span><span className="small muted">You pay {money(totalMonthlyYours(subs, ctx))} after splits</span></div>
          <div className="statcard"><span className="label">Per year</span><span className="big">{money(full * 12)}</span><span className="small muted">Trials not counted</span></div>
        </div>
        <div className="grid3">
          <button className="tile" onClick={() => navigate('/trials')}><b>Trials</b><span className="small muted">{subs.filter((s) => inTrial(s, now)).length} active</span></button>
          <button className="tile" onClick={() => navigate('/student')}><b>Student plans</b><span className="small muted">Save {money(studentSavings(subs, ctx))}/yr</span></button>
          <button className="tile" onClick={() => navigate('/break')}><b>Break planner</b><span className="small muted">{st.termEnd && st.termStart ? `${fmtShort(addDays(parseISO(st.termEnd), 1))} – ${fmtShort(addDays(parseISO(st.termStart), -1))}` : 'Set term dates'}</span></button>
        </div>
        <label className="search"><SearchIcon /><input id="subs-q" className="inp" placeholder="Search by name, category or price" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search subscriptions" /></label>
        <div className="chips">{FILTERS.map(([k, l]) => <Chip key={k} on={filter === k} onClick={() => setFilter(k)}>{l}</Chip>)}</div>
        <div className="split">
          <span className="label">{sort === 'next' ? 'Next charge first' : sort === 'price' ? 'Most expensive first' : 'A to Z'}</span>
          <select id="subs-sort" className="inp auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort">
            <option value="next">Next charge</option><option value="price">Price</option><option value="name">Name</option>
          </select>
        </div>
        <div className="card tight">
          {list.map((s) => <SubRow key={s.id} s={s} />)}
          {list.length === 0 && <p className="empty">{subs.length ? 'Nothing matches.' : 'No subscriptions yet.'}<br /><button className="btn sm soft mt" onClick={() => navigate('/add')}>Add one</button></p>}
        </div>
      </>)}
    </Screen>
  )
}

/** Shared tab: balances and shared subs. Groups, splitting and invites arrive in step 4 part 3. */
function SharedPreview() {
  const { state, ctx, money } = useLoaded()
  const b = balances(state.subs, ctx)
  const shared = state.subs.filter((s) => s.split && isActive(s))
  return (<>
    <div className="grid2">
      <div className="statcard"><span className="label">Owed to you</span><span className="big good-c">{money(b.owed)}</span><span className="small muted">{b.owedToYou.map((d) => `${d.person} · ${d.sub.name.split(' ')[0]}`).join(', ') || 'All settled'}</span></div>
      <div className="statcard"><span className="label">You owe</span><span className="big">{money(b.owe)}</span><span className="small muted">{b.youOwe.map((d) => `${d.person} · ${d.sub.name.split(' ')[0]}`).join(', ') || 'Nothing'}</span></div>
    </div>
    <p className="label">Shared subscriptions</p>
    <div className="card tight">{shared.map((s) => <SubRow key={s.id} s={s} />)}{shared.length === 0 && <p className="empty">No shared subscriptions yet. Turn on “Split with friends” when you add one.</p>}</div>
    <p className="small muted">Marking who has paid, groups and invites come in the next part of step 4.</p>
  </>)
}
