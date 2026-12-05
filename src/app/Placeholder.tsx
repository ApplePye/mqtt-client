/** Platzhalter für noch nicht implementierte Bereiche des Grundgerüsts. */
import type { ReactNode } from 'react'

export function Placeholder({ owner, title, children }: { owner: string; title: string; children?: ReactNode }) {
  return (
    <section className="placeholder">
      <header>
        <span className="placeholder-owner">{owner}</span> {title}
      </header>
      <p>Noch nicht implementiert.</p>
      {children}
    </section>
  )
}
