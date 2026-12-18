import Link from 'next/link'
import { ArrowDown } from 'lucide-react'
import { ArchiveFooter, ArchiveNav } from '@/components/public/archive-shell'
import { ProjectIndex } from '@/components/public/project-index'
import { RevealMask, revealDelay } from '@/components/public/reveal'
import { capabilities, getFeaturedProjects } from '@/lib/data'

const systemMap: { label: string; name: string; accent?: boolean }[] = [
  { label: 'NS-001 / Product', name: 'PleasureDrome', accent: true },
  { label: 'Infrastructure', name: 'Appwrite' },
  { label: 'Capability', name: 'Membership' },
  { label: 'NS-002 / Commerce', name: 'Hammah' },
  { label: 'Infrastructure', name: 'Supabase' },
  { label: 'Capability', name: 'Systems' },
]

/** Reveal stagger between capability rows. */
const CAPABILITY_STAGGER_MS = 120
/** The contact link follows its heading in. */
const CONTACT_CTA_DELAY_MS = 160

export default function Home() {
  const selected = getFeaturedProjects(3)

  return (
    <>
      <ArchiveNav />
      <main id="main" tabIndex={-1} className="page-frame">
        <section className="hero">
          <div className="hero-meta mono" data-reveal="up">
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

        <section className="intro" data-reveal="up">
          <span className="mono">01 / Orientation</span>
          <p>Northstack Collective designs and engineers digital products, interfaces, and systems.</p>
        </section>

        <section className="work-index">
          <div className="section-kicker mono" data-reveal="up">
            <span>02 / Selected work</span>
            <span>Archive index</span>
          </div>
          <ProjectIndex projects={selected} variant="stage" />
          <Link href="/work" className="btn-link">
            View complete archive <ArrowDown size={14} aria-hidden="true" />
          </Link>
        </section>

        <section className="statement">
          <span className="mono">03 / Position</span>
          <h2>
            <RevealMask>
              Useful things, <em>beautifully</em> considered.
            </RevealMask>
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
          <div className="section-kicker mono" data-reveal="up">
            <span>05 / Capabilities</span>
            <span>How we work</span>
          </div>
          {capabilities.map(([number, title, body], index) => (
            <div className="capability" key={number} data-reveal="up" style={revealDelay(index * CAPABILITY_STAGGER_MS)}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </section>

        <section className="profile-preview" data-reveal="up">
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
          <span className="mono" data-reveal="up">
            07 / Contact
          </span>
          <h2>
            <RevealMask>
              Let&apos;s build something <em>worth keeping.</em>
            </RevealMask>
          </h2>
          <Link href="/contact" className="btn-link" data-reveal="up" style={revealDelay(CONTACT_CTA_DELAY_MS)}>
            Start a conversation <ArrowDown size={14} aria-hidden="true" />
          </Link>
        </section>
      </main>
      <ArchiveFooter />
    </>
  )
}
