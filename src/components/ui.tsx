import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { BackIcon, ChevronIcon } from './Icons'
import { brandColor } from '../lib/format'

export function Avatar({ name, size = 38, color }: { name: string; size?: number; color?: string }) {
  return (
    <span className="av" aria-hidden="true" style={{ background: color ?? brandColor(name), width: size, height: size, fontSize: size * 0.42, borderRadius: size * 0.3 }}>
      {(String(name).trim()[0] ?? '?').toUpperCase()}
    </span>
  )
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={k === value} className={k === value ? 'on' : ''} onClick={() => onChange(k)}>{l}</button>
      ))}
    </div>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" className={on ? 'toggle on' : 'toggle'} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
}

export function Chip({ on, onClick, children }: { on?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" className={on ? 'chip on' : 'chip'} aria-pressed={!!on} onClick={onClick}>{children}</button>
}

export function Tag({ kind = 'neutral', children }: { kind?: 'trial' | 'acc' | 'shared' | 'good' | 'bad' | 'neutral'; children: ReactNode }) {
  return <span className={`tag ${kind}`}>{children}</span>
}

/** Full-screen page opened on top of a tab, with a back button. */
export function Sheet({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  const navigate = useNavigate()
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet-inner">
        <header className="top bar">
          <button className="ibtn" onClick={() => navigate(-1)} aria-label="Back"><BackIcon /></button>
          <h2>{title}</h2>
          {right ?? <span className="ibtn-space" />}
        </header>
        <div className="stack">{children}</div>
      </div>
    </div>
  )
}

export function Row({ title, sub, right, onClick, chevron }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; onClick?: () => void; chevron?: boolean }) {
  const inner = (<><div className="grow"><div className="t">{title}</div>{sub && <div className="s">{sub}</div>}</div>{right != null && <div className="r">{right}</div>}{chevron && <ChevronIcon />}</>)
  return onClick ? <button type="button" className="row" onClick={onClick}>{inner}</button> : <div className="row">{inner}</div>
}
