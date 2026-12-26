import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Sheet } from '../../components/ui'
import SubRow from '../../components/SubRow'
import { useLoaded } from '../../state/AppStore'
import { parseISO, relativeLabel } from '../../lib/dates'
import { isActive } from '../../lib/subs'
import { addMember, createGroup, deleteGroup, inviteLink, joinGroup } from '../../lib/sharing'
import { copyText } from '../../lib/clipboard'

export function GroupScreen() {
  const { id = '' } = useParams()
  const { state, now, update, showToast } = useLoaded()
  const navigate = useNavigate()
  const [member, setMember] = useState('')
  const [confirm, setConfirm] = useState(false)
  const g = state.groups.find((x) => x.id === id)
  if (!g) return <Sheet title="Not found"><p className="empty">This group was deleted.</p></Sheet>
  const link = inviteLink(g)
  const subsIn = state.subs.filter((s) => s.split?.group === g.id && isActive(s))
  const copy = async (t: string, what: string) => { const ok = await copyText(t); showToast(ok ? `${what} copied` : 'Couldn’t copy', ok ? undefined : 'Select the text and copy it yourself') }
  const add = async () => { if (!member.trim()) return; await update((st) => addMember(st, g.id, member)); setMember('') }

  return (
    <Sheet title={g.name}>
      <div className="alert acc"><div className="grow"><b>Only this group is shared</b><p className="small">Its shared subscriptions and who has paid. Your other subscriptions, allowance and notes stay on your phone.</p></div></div>
      <p className="label">Invite friends</p>
      <div className="card stack">
        <code className="small link-box">{link}</code>
        <div className="grid2">
          <button className="btn" onClick={() => copy(link, 'Link')}>Copy link</button>
          <button className="btn" onClick={() => copy(`Join our ${g.name} group on Subwise to split subscriptions: ${link}`, 'Invite')}>Copy invite</button>
        </div>
        <p className="small muted">Syncing between phones comes in a later step. For now the group lives on this phone, and you mark who has paid here.</p>
      </div>
      <p className="label">Members · {g.members.length}</p>
      <div className="card tight">
        {g.members.map((m) => <div key={m.n} className="row"><span className="face">{m.n[0]}</span><div className="grow t">{m.n}</div><span className="small muted">{m.s}</span></div>)}
        <div className="row">
          <input id="g-add" className="inp grow" placeholder="Add member by name" value={member} onChange={(e) => setMember(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add() }} />
          <button className="btn sm soft" onClick={add}>Add</button>
        </div>
      </div>
      <p className="label">Shared subscriptions in this group</p>
      <div className="card tight">{subsIn.map((s) => <SubRow key={s.id} s={s} />)}{subsIn.length === 0 && <p className="empty small">None yet. Open a subscription, tap Split it, then pick this group.</p>}</div>
      <p className="label">Activity</p>
      <div className="card tight">
        {g.feed.map((f, i) => <div key={i} className="row"><div className="grow small">{f.m}</div><div className="r small muted">{relativeLabel(parseISO(f.t), now)}</div></div>)}
        {g.feed.length === 0 && <p className="empty small">No activity yet.</p>}
      </div>
      {!confirm ? <button className="btn danger block" onClick={() => setConfirm(true)}>Delete group</button> : (
        <div className="card stack" role="alertdialog" aria-label="Confirm delete group">
          <p><b>Delete {g.name}?</b></p><p className="small muted">Its subscriptions stay split, just without the group.</p>
          <div className="grid2"><button className="btn" onClick={() => setConfirm(false)}>Keep it</button><button className="btn pri danger-bg" onClick={async () => { await update((st) => deleteGroup(st, g.id)); showToast('Group deleted'); navigate(-1) }}>Delete</button></div>
        </div>
      )}
    </Sheet>
  )
}

export function NewGroupScreen() {
  const { state, now, update, showToast } = useLoaded()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const pre = state.subs.find((s) => s.id === params.get('sub'))
  const [name, setName] = useState(pre ? `${pre.name.split(' ')[0]} group` : '')
  const [subId, setSubId] = useState(pre?.id ?? '')
  const [people, setPeople] = useState(pre?.split ? pre.split.people.filter((p) => p !== 'You').join(', ') : '')
  const [error, setError] = useState('')
  const subs = state.subs.filter(isActive)
  const chosen = subs.find((s) => s.id === subId)

  const create = async () => {
    if (!name.trim()) return setError('Name the group first.')
    let gid = ''
    await update((st) => { const r = createGroup(st, name, people.split(','), subId, now); gid = r.id; return r.state })
    showToast('Group created', chosen ? `${chosen.name} is split with ${name.trim()}` : 'Invite people from the group page')
    navigate(`/group/${gid}`, { replace: true })
  }

  return (
    <Sheet title="New group">
      <p className="muted">Make a group for one subscription, like “Netflix with flatmates”, so only those people see who has paid.</p>
      <label className="field"><span>Group name</span><input id="ng-name" className="inp" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Netflix crew" /></label>
      <label className="field"><span>For which subscription</span>
        <select id="ng-sub" className="inp" value={subId} onChange={(e) => setSubId(e.target.value)}>
          <option value="">Several subscriptions (pick later)</option>
          {subs.map((s) => <option key={s.id} value={s.id}>{s.name}{s.split?.group ? ` · already in ${state.groups.find((g) => g.id === s.split!.group)?.name ?? 'a group'}` : ''}</option>)}
        </select>
      </label>
      <label className="field"><span>Members besides you (comma separated)</span><input id="ng-people" className="inp" value={people} onChange={(e) => setPeople(e.target.value)} placeholder="Sam, Priya, Leo" /></label>
      {chosen && <p className="small muted">{chosen.name} will be split equally between you and these people, and linked to the group. You can change amounts or who pays afterwards.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn pri block" onClick={create}>Create group</button>
    </Sheet>
  )
}

export function JoinScreen() {
  const { now, update, showToast } = useLoaded()
  const navigate = useNavigate()
  const [link, setLink] = useState('')
  const join = async () => {
    let gid = ''
    let ok = true
    await update((st) => { const r = joinGroup(st, link, now); if (!r) { ok = false; return st } gid = r.id; return r.state })
    if (!ok) return showToast('That doesn’t look like an invite link', 'It should contain /join/')
    navigate(`/group/${gid}`, { replace: true })
  }
  return (
    <Sheet title="Join a group">
      <p className="muted">Paste the invite link a friend sent you.</p>
      <input id="join-link" className="inp" placeholder="https://subwise.app/join/…" value={link} onChange={(e) => setLink(e.target.value)} />
      <button className="btn pri block" onClick={join}>Join group</button>
      <p className="small muted">Until syncing arrives in a later step, joining makes a copy of the group on this phone.</p>
    </Sheet>
  )
}
