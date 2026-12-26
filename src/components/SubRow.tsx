import { useNavigate } from 'react-router-dom'
import { Avatar, Tag } from './ui'
import { useLoaded } from '../state/AppStore'
import { fmtShort, parseISO, shortCountdown } from '../lib/dates'
import { inTrial, isActive, isCounted, nextCharge, personAmount, studentOffer, usageVerdict } from '../lib/subs'
import type { Subscription } from '../lib/types'
import { cycleWord, perWord } from '../lib/format'

export function SubTags({ s }: { s: Subscription }) {
  const { now, ctx, money } = useLoaded()
  const tags = []
  if (!isActive(s)) tags.push(<Tag key="c">Cancelled{s.endedAt ? ` ${fmtShort(parseISO(s.endedAt))}` : ''}</Tag>)
  if (inTrial(s, now)) tags.push(<Tag key="t" kind="trial">Trial · cancel by {fmtShort(parseISO(s.trial!.cancelBy))}</Tag>)
  const pause = (s.pauses ?? []).find((p) => parseISO(p.to) >= now)
  if (pause) tags.push(<Tag key="p">Paused {fmtShort(parseISO(pause.from))} – {fmtShort(parseISO(pause.to))}</Tag>)
  const st = studentOffer(s, ctx)
  if (st) tags.push(<Tag key="st" kind="acc">Student plan: {st.price === 0 ? 'free' : money(st.price, 'USD')}</Tag>)
  if (s.onStudent) tags.push(<Tag key="on" kind="good">Student price</Tag>)
  if (s.split && isActive(s)) tags.push(<Tag key="sh" kind="shared">Shared by {s.split.people.length} · you pay {money(personAmount(s, 'You'), s.cur)}</Tag>)
  const u = usageVerdict(s)
  if (u?.level === 'bad' && isCounted(s, now)) tags.push(<Tag key="u" kind="bad">{u.text}</Tag>)
  return tags.length ? <div className="tags">{tags}</div> : null
}

export default function SubRow({ s, right }: { s: Subscription; right?: string }) {
  const navigate = useNavigate()
  const { now, money } = useLoaded()
  const n = nextCharge(s, now)
  const tr = inTrial(s, now)
  const line = !isActive(s) ? 'Ended' : tr ? `Trial ends ${fmtShort(parseISO(s.trial!.ends))} · then ${money(s.price, s.cur)}${perWord(s)}` : n ? `${cycleWord(s)} · ${fmtShort(n)}` : 'No upcoming charge'
  return (
    <button type="button" className="row" onClick={() => navigate(`/sub/${s.id}`)}>
      <Avatar name={s.name} />
      <div className="grow">
        <div className="t ellipsis">{s.name}</div>
        <div className="s">{line}</div>
        <SubTags s={s} />
      </div>
      <div className="r">
        <div className="amt">{money(tr ? 0 : s.price, s.cur)}</div>
        <div className="s">{right ?? (n && isActive(s) ? shortCountdown(n, now) : '')}</div>
      </div>
    </button>
  )
}
