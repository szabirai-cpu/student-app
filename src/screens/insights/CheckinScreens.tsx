import { useNavigate } from 'react-router-dom'
import { Avatar, Sheet, Tag } from '../../components/ui'
import { ChevronIcon } from '../../components/Icons'
import { useLoaded } from '../../state/AppStore'
import { fmtMonth, toYM } from '../../lib/dates'
import { isCounted, monthlyYours } from '../../lib/subs'
import { setUsage, worthList } from '../../lib/insights'
import type { Usage } from '../../lib/types'

export function CheckinScreen() {
  const { state, now, ctx, money, update } = useLoaded()
  const navigate = useNavigate()
  const k = toYM(now)
  const list = state.subs.filter((s) => isCounted(s, now))
  const left = list.filter((s) => !(s.usage ?? {})[k]).length
  return (
    <Sheet title="Monthly check-in">
      <p className="muted">Did you use these in {fmtMonth(now)}? Honest answers find money you’re wasting.</p>
      <p className="small muted">{left ? `${left} left to answer` : 'All answered. Nice.'}</p>
      <div className="card tight">
        {list.map((s) => {
          const u = (s.usage ?? {})[k]
          return (
            <div key={s.id} className="row wrap">
              <Avatar name={s.name} />
              <div className="grow"><div className="t">{s.name}</div><div className="s">{money(monthlyYours(s, ctx))}/mo</div></div>
              <div className="seg flat" role="radiogroup" aria-label={`Did you use ${s.name}?`}>
                {([['yes', 'Yes'], ['some', 'A bit'], ['no', 'No']] as [Usage, string][]).map(([v, l]) => (
                  <button key={v} role="radio" aria-checked={u === v} className={u === v ? 'on' : ''} onClick={() => update((st) => setUsage(st, s.id, v, now))}>{l}</button>
                ))}
              </div>
            </div>
          )
        })}
        {list.length === 0 && <p className="empty small">No paid subscriptions to check.</p>}
      </div>
      <button className="btn pri block" onClick={() => navigate('/worth')}>See what’s worth it</button>
    </Sheet>
  )
}

export function WorthScreen() {
  const { state, ctx, money } = useLoaded()
  const navigate = useNavigate()
  const list = worthList(state.subs, ctx)
  return (
    <Sheet title="Worth it?">
      <p className="muted">Based on your last three check-ins.</p>
      <div className="card tight">
        {list.map(({ sub, verdict, monthly }) => (
          <button key={sub.id} className="row" onClick={() => navigate(`/sub/${sub.id}`)}>
            <Avatar name={sub.name} />
            <div className="grow"><div className="t">{sub.name}</div><div className="s">{money(monthly)}/mo · {money(monthly * 12)}/yr</div>
              <div className="tags">{verdict ? <Tag kind={verdict.level === 'neutral' ? 'neutral' : verdict.level}>{verdict.text}</Tag> : <Tag>No check-ins yet</Tag>}</div></div>
            <ChevronIcon />
          </button>
        ))}
      </div>
      <button className="btn soft block" onClick={() => navigate('/checkin')}>Answer this month’s check-in</button>
    </Sheet>
  )
}
