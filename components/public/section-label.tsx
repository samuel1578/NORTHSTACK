import type { ReactNode } from 'react'

/** A numbered section label, "05 / Services": a small muted number, then the label larger in the accent colour. */
export function SectionLabel({ number, children }: { number: string; children: ReactNode }) {
  return (
    <>
      <span className="label-num">{number} /</span> <span className="label-text">{children}</span>
    </>
  )
}

/** Renders "NN / Label" strings as a SectionLabel; anything else is returned as-is. */
export function sectionLabel(text: string): ReactNode {
  const match = /^(\d+)\s*\/\s*(.+)$/.exec(text)
  return match ? <SectionLabel number={match[1]}>{match[2]}</SectionLabel> : text
}
