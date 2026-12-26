import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar, Sheet, Tag } from '../components/ui'
import { useLoaded } from '../state/AppStore'
import { addMonths, fmtShort, parseISO, toISO } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { catalogFor } from '../lib/catalog'
import { parseSms, type SmsMatch } from '../lib/sms'
import { isActive } from '../lib/subs'

const SAMPLE = `Your Visa card ending 42 was charged USD 20.00 at OPENAI *CHATGPT SUBSCR on 21-10-26.

bKash: You have paid Tk 99.00 to CHORKI. Fee Tk 0.00. TrxID 9KX2LMN on 22/10/2026

Txn alert: INR 149.00 debited from A/c XX1234 for DISNEY+ HOTSTAR on 20-Oct-26.

Purchase of $13.99 at GOOGLE *YouTubePremium approved, card ••42, Oct 12.`

/** Link to the add form with fields filled from a found charge. The next charge is one cycle after it. */
function prefillLink(r: SmsMatch): string {
  const next = r.cycle === 'year' ? addMonths(parseISO(r.date), 12) : addMonths(parseISO(r.date), 1)
  const q = new URLSearchParams({ name: r.name, price: String(r.price), cur: r.cur, cycle: r.cycle, anchor: toISO(next), start: r.date, cat: r.cat })
  return `/add/new?${q}`
}

export default function SmsScreen() {
  const { state, now } = useLoaded()
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [found, setFound] = useState<SmsMatch[] | null>(null)
  const tracked = state.subs.filter(isActive).map((s) => s.name)

  return (
    <Sheet title="Paste a bank SMS">
      <p className="muted">Copy card, bKash or bank alert messages and paste them here, one per paragraph. They’re read on this device only.</p>
      <textarea id="sms-text" className="inp" rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Your Visa card ending 42 was charged USD 20.00 at OPENAI *CHATGPT on 21-10-26" />
      <div className="grid2">
        <button className="btn pri" onClick={() => setFound(parseSms(text, now, tracked))}>Find subscriptions</button>
        <button className="btn" onClick={() => { setText(SAMPLE); setFound(null) }}>Paste examples</button>
      </div>
      {found && (<>
        <p className="label">Found {found.length}</p>
        <div className="card tight">
          {found.map((r, i) => (
            <div key={i} className="row">
              <Avatar name={r.name} color={catalogFor(r.name)?.col} />
              <div className="grow"><div className="t">{r.name}</div><div className="s">{formatMoney(r.price, r.cur)} · {fmtShort(parseISO(r.date))}{r.known ? '' : ' · not in the list'}</div>{r.duplicate && <div className="tags"><Tag>Already tracked</Tag></div>}</div>
              {!r.duplicate && <button className="btn sm pri" onClick={() => navigate(prefillLink(r))}>Add</button>}
            </div>
          ))}
          {found.length === 0 && <p className="empty small">No amounts or merchants found. Check the message has an amount like “BDT 1,500” or “$20”.</p>}
        </div>
      </>)}
    </Sheet>
  )
}
