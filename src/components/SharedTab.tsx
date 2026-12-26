import { useNavigate } from 'react-router-dom'
import { Avatar } from './ui'
import { ChevronIcon } from './Icons'
import { useLoaded } from '../state/AppStore'
import { fmtMonth, parseISO } from '../lib/dates'
import { balances, isActive, payerFor, periodKey, personAmount } from '../lib/subs'
import { togglePaid } from '../lib/sharing'
import { cycleWord } from '../lib/format'

/** The Shared tab on Subs: balances, shared subs with who has paid, and groups. */
export default function SharedTab() {
  const { state, now, ctx, money, update, showToast } = useLoaded()
  const navigate = useNavigate()
  const b = balances(state.subs, ctx)
  const shared = state.subs.filter((s) => s.split && isActive(s))
  const groupName = (id: string) => state.groups.find((g) => g.id === id)?.name

  return (<>
    <div className="grid2">
      <div className="statcard"><span className="label">Owed to you</span><span className="big good-c">{money(b.owed)}</span><span className="small muted">{b.owedToYou.map((d) => `${d.person} · ${d.sub.name.split(' ')[0]}`).join(', ') || 'All settled'}</span></div>
      <div className="statcard"><span className="label">You owe</span><span className={b.owe ? 'big trial-c' : 'big'}>{money(b.owe)}</span><span className="small muted">{b.youOwe.map((d) => `${d.person} · ${d.sub.name.split(' ')[0]}`).join(', ') || 'Nothing'}</span></div>
    </div>
    <p className="label">Shared subscriptions</p>
    <div className="card tight">
      {shared.map((s) => {
        const sp = s.split!
        const k = periodKey(s, now)
        const paid = sp.paid[k] ?? {}
        const payer = payerFor(s, parseISO(k))
        const paidN = sp.people.filter((p) => paid[p] || p === payer).length
        const iOwe = payer !== 'You' && !paid.You
        return (
          <div key={s.id} className="shared-item">
            <button className="row" onClick={() => navigate(`/sub/${s.id}/split`)}>
              <Avatar name={s.name} />
              <div className="grow"><div className="t">{s.name}</div><div className="s">{payer === 'You' ? 'You pay' : `${payer} pays`} · split {sp.people.length} ways{sp.rotate ? ' · rotates' : ''}{sp.group && groupName(sp.group) ? ` · ${groupName(sp.group)}` : ''}</div></div>
              <div className="r"><div className="amt">{money(personAmount(s, 'You'), s.cur)}</div><div className="s">{cycleWord(s)}</div></div>
            </button>
            <div className="split pad">
              <div className="faces">{sp.people.map((p) => <span key={p} title={p} className={paid[p] || p === payer ? 'face paid' : 'face'}>{p[0]}</span>)}</div>
              {iOwe
                ? <button className="btn sm pri" onClick={async () => { await update((st) => togglePaid(st, s.id, 'You', now).state); showToast('Marked as paid') }}>Mark paid</button>
                : <span className="small muted">{fmtMonth(parseISO(k))}: {paidN} of {sp.people.length} paid</span>}
            </div>
          </div>
        )
      })}
      {shared.length === 0 && <p className="empty small">No shared subscriptions yet. Open a subscription and tap “Split it”.</p>}
    </div>
    <p className="label">Groups</p>
    <div className="card tight">
      {state.groups.map((g) => (
        <button key={g.id} className="row" onClick={() => navigate(`/group/${g.id}`)}>
          <Avatar name={g.name} color="var(--shared)" />
          <div className="grow"><div className="t">{g.name}</div><div className="s">{g.members.length} people · {g.synced ? 'synced' : 'on this phone only'}</div></div>
          <ChevronIcon />
        </button>
      ))}
      {state.groups.length === 0 && <p className="empty small">No groups yet.</p>}
    </div>
    <div className="grid2">
      <button className="btn soft" onClick={() => navigate('/group/new')}>New group</button>
      <button className="btn" onClick={() => navigate('/group/join')}>Join with a link</button>
    </div>
  </>)
}
