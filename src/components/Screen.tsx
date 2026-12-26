import type { ReactNode } from 'react'

export default function Screen({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="screen">
      <header className="top"><h1>{title}</h1></header>
      {children}
    </section>
  )
}

export function Placeholder({ step, items }: { step: number; items: string[] }) {
  return (
    <div className="card">
      <p className="label">Coming in step {step}</p>
      <ul className="todo">{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </div>
  )
}
