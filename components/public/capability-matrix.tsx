'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent } from 'react'
import { capabilityLabels, type Capability, type Project } from '@/lib/projects'
import { REDUCED_MOTION, useMediaQuery } from '@/lib/use-media-query'
import { ProjectCover } from './project-cover'

/** Stack items shown in the side panel. */
const PANEL_STACK_ITEMS = 4

const pad = (n: number) => String(n).padStart(2, '0')
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const accentStyle = (project: Project) => ({ '--project-accent': project.accent }) as CSSProperties

type Column = { id: Capability; label: string; projects: Project[] }
type Focus = { kind: 'row'; id: string } | { kind: 'col'; id: Capability } | null

/** Capabilities present in these projects, most common first, then by label. */
function columnsFor(projects: Project[]): Column[] {
  return (Object.keys(capabilityLabels) as Capability[])
    .map((id) => ({ id, label: capabilityLabels[id], projects: projects.filter((project) => project.capabilities.includes(id)) }))
    .filter((column) => column.projects.length > 0)
    .sort((a, b) => b.projects.length - a.projects.length || a.label.localeCompare(b.label))
}

/* ---------- Desktop: table + side panel ---------- */

function MatrixTable({ projects, columns, capHref }: { projects: Project[]; columns: Column[]; capHref: (id: Capability) => string }) {
  const [focus, setFocus] = useState<Focus>(null)
  const reducedMotion = useMediaQuery(REDUCED_MOTION)
  // Hidden from the first render, so dots already on screen don't flash before popping.
  const [pop, setPop] = useState<'idle' | 'pending' | 'run'>(reducedMotion ? 'idle' : 'pending')
  const table = useRef<HTMLTableElement>(null)

  // Dots pop in the first time the table is seen. Never under reduced motion.
  useEffect(() => {
    if (reducedMotion) {
      setPop('idle')
      return
    }
    if (pop !== 'pending') return
    const el = table.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        setPop('run')
      },
      { threshold: 0.2 },
    )
    io.observe(el)
    return () => io.disconnect()
    // Runs once per mount; `pop` only moves forward.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion])

  const row = focus?.kind === 'row' ? projects.find((project) => project.id === focus.id) : undefined
  const column = focus?.kind === 'col' ? columns.find((item) => item.id === focus.id) : undefined

  function rowState(project: Project) {
    if (row) return row.id === project.id ? 'lit' : 'dim'
    if (column) return project.capabilities.includes(column.id) ? undefined : 'dim'
    return undefined
  }

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocus(null)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') setFocus(null)
  }

  return (
    <div className="matrix-layout" onBlur={onBlur} onKeyDown={onKeyDown}>
      <div className="matrix-scroll">
        <table ref={table} className="matrix-table" data-pop={pop} onPointerLeave={() => setFocus(null)}>
          <caption className="visually-hidden">Capabilities delivered in each project</caption>
          <thead>
            <tr>
              <td className="matrix-corner" />
              {columns.map((item, c) => (
                <th
                  key={item.id}
                  scope="col"
                  className="matrix-col"
                  data-lit={column?.id === item.id ? 'true' : undefined}
                  style={{ '--col': c } as CSSProperties}
                >
                  <Link
                    href={capHref(item.id)}
                    className="matrix-col-link"
                    onPointerEnter={() => setFocus({ kind: 'col', id: item.id })}
                    onFocus={() => setFocus({ kind: 'col', id: item.id })}
                  >
                    <span className="mono matrix-col-label">{item.label}</span>
                    <span className="mono matrix-col-count">
                      {pad(item.projects.length)}
                      <span className="visually-hidden"> {item.projects.length === 1 ? 'project' : 'projects'}</span>
                    </span>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id} className="matrix-row" data-state={rowState(project)}>
                <th scope="row" className="matrix-row-head">
                  <Link
                    href={`/work/${project.slug}`}
                    className="matrix-row-link"
                    style={accentStyle(project)}
                    onPointerEnter={() => setFocus({ kind: 'row', id: project.id })}
                    onFocus={() => setFocus({ kind: 'row', id: project.id })}
                  >
                    <span className="accent-dot" aria-hidden="true" />
                    {project.title}
                  </Link>
                </th>
                {columns.map((item, c) => {
                  const has = project.capabilities.includes(item.id)
                  return (
                    <td
                      key={item.id}
                      className="matrix-cell"
                      data-lit={column?.id === item.id ? 'true' : undefined}
                      style={{ '--col': c } as CSSProperties}
                    >
                      {has && <span className="matrix-dot" aria-hidden="true" />}
                      <span className="visually-hidden">{has ? 'Yes' : 'No'}</span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <aside className="matrix-panel" aria-live="polite">
        {row ? (
          <div className="matrix-panel-body" key={row.id} style={accentStyle(row)}>
            <div className="matrix-panel-cover">
              <ProjectCover project={row} decorative />
            </div>
            <p className="mono matrix-panel-kicker">
              <span className="accent-dot" aria-hidden="true" />
              {row.archiveCode} / {row.title}
            </p>
            <p className="matrix-panel-text">{row.oneLiner}</p>
            {row.stack.length > 0 && (
              <ul className="tag-list" aria-label="Stack">
                {row.stack.slice(0, PANEL_STACK_ITEMS).map((item) => (
                  <li className="mono tag-chip" key={item}>
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : column ? (
          <div className="matrix-panel-body" key={column.id}>
            <p className="matrix-panel-title">
              {column.label} — {plural(column.projects.length, 'project')}
            </p>
            <ul className="matrix-panel-list">
              {column.projects.map((project) => (
                <li key={project.id} style={accentStyle(project)}>
                  <span className="accent-dot" aria-hidden="true" />
                  {project.title}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mono matrix-panel-hint">Hover or focus a project or a capability.</p>
        )}
      </aside>
    </div>
  )
}

/* ---------- Mobile: capability cards ---------- */

function MatrixCards({ columns, capHref }: { columns: Column[]; capHref: (id: Capability) => string }) {
  const [current, setCurrent] = useState(0)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = scroller.current
    if (!root) return
    const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-card]'))
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(Number((entry.target as HTMLElement).dataset.card))
        }
      },
      { root, threshold: 0.6 },
    )
    cards.forEach((card) => io.observe(card))
    return () => io.disconnect()
  }, [columns])

  return (
    <div className="matrix-cards-wrap">
      <div ref={scroller} className="matrix-cards">
        {columns.map((item, i) => (
          <article
            key={item.id}
            className="matrix-card"
            data-card={i}
            tabIndex={0}
            aria-labelledby={`matrix-card-${item.id}`}
          >
            <h3 id={`matrix-card-${item.id}`} className="matrix-card-title">
              {item.label}
            </h3>
            <p className="mono matrix-card-count">{plural(item.projects.length, 'project')}</p>
            <ul className="matrix-card-list">
              {item.projects.map((project) => (
                <li key={project.id}>
                  <Link href={`/work/${project.slug}`} style={accentStyle(project)}>
                    <span className="accent-dot" aria-hidden="true" />
                    {project.title}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={capHref(item.id)} className="btn-link matrix-card-all">
              See all ↗
            </Link>
          </article>
        ))}
      </div>
      <p className="mono matrix-cards-count" aria-hidden="true">
        {pad(Math.min(current + 1, columns.length))} / {pad(columns.length)}
      </p>
    </div>
  )
}

/* ---------- Public component ---------- */

/** The /work "Compare" view: which capabilities each project delivered. */
export function CapabilityMatrix({ projects, capHref }: { projects: Project[]; capHref: (id: Capability) => string }) {
  const columns = useMemo(() => columnsFor(projects), [projects])
  const ordered = useMemo(() => [...projects].sort((a, b) => a.order - b.order), [projects])

  return (
    <div className="matrix">
      <div className="matrix-desktop">
        <MatrixTable projects={ordered} columns={columns} capHref={capHref} />
      </div>
      <div className="matrix-mobile">
        <MatrixCards columns={columns} capHref={capHref} />
      </div>
    </div>
  )
}
