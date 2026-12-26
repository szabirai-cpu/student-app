import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Seg, Sheet } from '../../components/ui'
import { ChevronIcon } from '../../components/Icons'
import { useLoaded } from '../../state/AppStore'
import { addDays, fmtMonthYear, fmtShort, parseISO, toISO } from '../../lib/dates'
import { roundFor } from '../../lib/money'
import { occurrences, payerFor, periodKey, personAmount } from '../../lib/subs'
import { addPerson, nudgeText, removePerson, setAmount, setPayer, setSplitMode, startSplit, stopSplit, togglePaid } from '../../lib/sharing'
import { copyText } from '../../lib/clipboard'
import { perWord } from '../../lib/format'

export default function SplitScreen() {
  const { id = '' } = useParams()
  const { state, now, money, update, showToast } = useLoaded()
  const navigate = useNavigate()
  const [newPerson, setNewPerson] = useState('')
  const s = state.subs.find((x) => x.id === id)
  if (!s) return <Sheet title="Not found"><p className="empty">This subscription was deleted.</p></Sheet>
  if (!s.split) {
    return (
      <Sheet title={`Split ${s.name}`}>
        <p className="muted">Split {money(s.price, s.cur)}{perWord(s)} with friends and keep track of who has paid each time.</p>
        <button className="btn pri block" onClick={() => update((st) => startSplit(st, s.id))}>Start splitting</button>
      </Sheet>
    )
  }
  const sp = s.split
  const k = periodKey(s, now)
  const paid = sp.paid[k] ?? {}
  const payer = payerFor(s, parseISO(k))
  const paidN = sp.people.filter((p) => paid[p] || p === payer).length
  const group = state.groups.find((g) => g.id === sp.group)
  const handle = state.settings.payHandle
  const earlier = occurrences(s, addDays(now, -400), addDays(parseISO(k), -1)).reverse().slice(0, 4)
  const first = s.name.split(' ')[0]
  const customTotal = sp.people.reduce((a, p) => a + personAmount(s, p), 0)

  const mark = async (p: string) => {
    let nowPaid = false
    await update((st) => { const r = togglePaid(st, s.id, p, now); nowPaid = r.nowPaid; return r.state })
    if (nowPaid) showToast(p === 'You' ? 'Marked as paid' : `${p} marked as paid`)
  }
  const nudge = async (p: string) => {
    const ok = await copyText(nudgeText(s, p, handle, now))
    showToast(ok ? 'Nudge copied' : 'Couldn’t copy', ok ? `Paste it in your chat with ${p}` : 'Your browser blocked copying')
  }
  const add = async () => { if (!newPerson.trim()) return; await update((st) => addPerson(st, s.id, newPerson)); setNewPerson('') }

  return (
    <Sheet title={s.name}>
      <div className="card center">
        <p className="big">{money(personAmount(s, 'You'), s.cur)} <span className="small muted">{sp.mode === 'equal' ? 'each' : 'your part'}</span></p>
        <p className="small muted">{money(s.price, s.cur)}{perWord(s)} split {sp.people.length} ways · {payer === 'You' ? 'you pay' : `${payer} pays`} {first}</p>
      </div>
      <Seg value={sp.mode} label="Split mode" onChange={(m) => update((st) => setSplitMode(st, s.id, m))} options={[['equal', 'Equal'], ['custom', 'Custom amounts']]} />
      <label className="card row">
        <div className="grow"><div className="t">Who pays the service</div><div className="s">{sp.rotate ? 'Rotates every month' : 'Same person every time'}</div></div>
        <select id="sp-payer" className="inp auto" value={sp.rotate ? '__rotate' : sp.payer} onChange={(e) => update((st) => setPayer(st, s.id, e.target.value))}>
          {sp.people.map((p) => <option key={p} value={p}>{p}</option>)}
          <option value="__rotate">Rotate monthly</option>
        </select>
      </label>
      <div className="split"><span className="label">{fmtMonthYear(parseISO(k))} · charged {fmtShort(parseISO(k))}</span><span className="label">{paidN} of {sp.people.length} paid</span></div>
      <div className="card tight">
        {sp.people.map((p) => {
          const isPayer = p === payer
          const isPaid = !!paid[p] || isPayer
          const amt = personAmount(s, p)
          return (
            <div key={p} className="row wrap">
              <span className={isPaid ? 'face paid' : 'face'}>{p[0]}</span>
              <div className="grow">
                <div className="t">{p}</div>
                <div className="s">{isPayer ? `Paid ${first}` : isPaid ? (payer === 'You' ? 'Paid you back' : `Paid ${payer}`) : (payer === 'You' ? `Owes you ${money(amt, s.cur)}` : `Owes ${payer} ${money(amt, s.cur)}`)}</div>
                {p !== 'You' && <button className="link small muted" aria-label={`Remove ${p}`} onClick={() => update((st) => removePerson(st, s.id, p))}>Remove</button>}
              </div>
              {sp.mode === 'custom' && (
                <input className="inp amt-in" inputMode="decimal" aria-label={`Amount for ${p}`} defaultValue={String(sp.amounts[p] ?? roundFor(s.price / sp.people.length, s.cur))}
                  onBlur={(e) => { const v = parseFloat(e.target.value); if (!Number.isNaN(v) && v >= 0) update((st) => setAmount(st, s.id, p, v)) }} />
              )}
              {isPaid
                ? <span className="r amt num">{money(amt, s.cur)}{!isPayer && <> <button className="link small" onClick={() => mark(p)}>Undo</button></>}</span>
                : <div className="r inline">
                    {payer === 'You' && <button className="btn sm" onClick={() => nudge(p)}>Nudge</button>}
                    <button className="btn sm pri" onClick={() => mark(p)}>Mark paid</button>
                  </div>}
            </div>
          )
        })}
        <div className="row">
          <input id="sp-add" className="inp grow" placeholder="Add person" value={newPerson} onChange={(e) => setNewPerson(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add() }} />
          <button className="btn sm soft" onClick={add}>Add</button>
        </div>
      </div>
      {sp.mode === 'custom' && <p className={Math.abs(customTotal - s.price) > 0.01 ? 'small danger' : 'small muted'}>Amounts should add up to {money(s.price, s.cur)}. Now: {money(customTotal, s.cur)}.</p>}
      {group
        ? <button className="alert acc" onClick={() => navigate(`/group/${group.id}`)}><div className="grow"><b>Group: {group.name}{group.synced ? ' · synced' : ''}</b><p className="small">Everyone in the group sees who has paid.</p></div><ChevronIcon /></button>
        : <button className="btn soft block" onClick={() => navigate(`/group/new?sub=${s.id}`)}>Create a group for {s.name}</button>}
      {!handle && <p className="small muted">Add your bKash, UPI or PayPal handle in Me so nudges include how to pay you.</p>}
      {earlier.length > 0 && (<>
        <p className="label">Earlier</p>
        <div className="card tight">
          {earlier.map((d) => {
            const m = sp.paid[toISO(d)]
            const pay = payerFor(s, d)
            const n = m ? sp.people.filter((p) => m[p] || p === pay).length : sp.people.length
            return <div key={toISO(d)} className="row"><div className="grow">{fmtMonthYear(d)}</div><div className={n === sp.people.length ? 'r small' : 'r small muted'}>{n === sp.people.length ? `All ${n} paid` : `${n} of ${sp.people.length} paid`}</div></div>
          })}
        </div>
      </>)}
      <button className="btn danger block" onClick={async () => { await update((st) => stopSplit(st, s.id)); showToast('Stopped splitting'); navigate(-1) }}>Stop splitting</button>
    </Sheet>
  )
}
