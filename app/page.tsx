import Link from 'next/link'
import { ArrowDown } from 'lucide-react'
import { ArchiveFooter, ArchiveNav } from '@/components/public/archive-shell'
import { capabilities, getFeaturedProjects, projectArt } from '@/lib/data'

const systemMap: { label: string; name: string; accent?: boolean }[] = [
  { label: 'NS-001 / Product', name: 'PleasureDrome', accent: true },
  { label: 'Infrastructure', name: 'Appwrite' },
  { label: 'Capability', name: 'Membership' },
  { label: 'NS-002 / Commerce', name: 'Hammah' },
  { label: 'Infrastructure', name: 'Supabase' },
  { label: 'Capability', name: 'Systems' },
]

export default function Home() {
  const selected = getFeaturedProjects(3)

  return (
    <>
      <ArchiveNav />
      <main id="main" tabIndex={-1} className="page-frame">
        <section className="hero">
          <div className="hero-meta mono">
            <span>NS / Archive / 2026</span>
            <span>Product / Design / Engineering</span>
          </div>
          <h1>
            <span>Northstack</span>
            <span>Collective</span>
          </h1>
          <div className="hero-bottom mono">
            <span>Digital systems archive</span>
            <span>
              <ArrowDown size={13} aria-hidden="true" /> Scroll to explore
            </span>
          </div>
        </section>

        <section className="intro">
          <span className="mono">01 / Orientation</span>
          <p>Northstack Collective designs and engineers digital products, interfaces, and systems.</p>
        </section>

        <section className="work-index">
          <div className="section-kicker mono">
            <span>02 / Selected work</span>
            <span>Archive index</span>
          </div>
          <div className="project-art art-large" style={projectArt('pleasure')} />
          <div>
            {selected.map((project) => (
              <Link className="project-row" key={project.id} href={`/work/${project.slug}`}>
                <span className="code">{project.archiveCode}</span>
                <h2>{project.title}</h2>
                <span className="category">{project.category}</span>
                <span className="year">{project.year}</span>
              </Link>
            ))}
          </div>
          <Link href="/work" className="btn-link">
            View complete archive <ArrowDown size={14} aria-hidden="true" />
          </Link>
        </section>

        <section className="statement">
          <span className="mono">03 / Position</span>
          <h2>
            Useful things, <em>beautifully</em> considered.
          </h2>
        </section>

        <section className="system-map">
          <div className="section-kicker mono">
            <span>04 / System map</span>
            <span>Relations / 04</span>
          </div>
          <div className="map-grid">
            {systemMap.map((node) => (
              <div className={node.accent ? 'map-node accent' : 'map-node'} key={`${node.label}-${node.name}`}>
                <span>{node.label}</span>
                <strong>{node.name}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="capabilities">
          <div className="section-kicker mono">
            <span>05 / Capabilities</span>
            <span>How we work</span>
          </div>
          {capabilities.map(([number, title, body]) => (
            <div className="capability" key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </section>

        <section className="profile-preview">
          <span className="mono">06 / Profile</span>
          <div>
            <h2>Between the idea and the interface.</h2>
            <p>
              Northstack is a small, independent practice for people building the next useful thing. We work across the
              seams where product thinking, visual language, and engineering meet.
            </p>
            <Link href="/profile" className="btn-link">
              Read profile <ArrowDown size={14} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="statement">
          <span className="mono">07 / Contact</span>
          <h2>
            Let&apos;s build something <em>worth keeping.</em>
          </h2>
          <Link href="/contact" className="btn-link">
            Start a conversation <ArrowDown size={14} aria-hidden="true" />
          </Link>
        </section>
      </main>
      <ArchiveFooter />
    </>
  )
}
