import type { ReactNode } from 'react'

export default function Screen({ title, right, children }: { title: ReactNode; right?: ReactNode; children?: ReactNode }) {
  return (
    <section className="screen">
      <header className="top bar"><h1>{title}</h1>{right}</header>
      {children}
    </section>
  )
}

export function Placeholder({ step, items }: { step: number | string; items: string[] }) {
  return (
    <div className="card">
      <p className="label">Coming in step {step}</p>
      <ul className="todo">{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </div>
  )
}
