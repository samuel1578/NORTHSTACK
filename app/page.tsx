import Link from 'next/link'
import { ArrowDown } from 'lucide-react'
import { ArchiveFooter, ArchiveNav } from '@/components/public/archive-shell'
import { HeroScroll } from '@/components/public/hero-scroll'
import { ProjectIndex } from '@/components/public/project-index'
import { RevealMask, reveal } from '@/components/public/reveal'
import { SectionLabel } from '@/components/public/section-label'
import { SystemMap } from '@/components/public/system-map'
import { capabilities, getFeaturedProjects, getPublishedProjects } from '@/lib/data'
import { buildSystemMap } from '@/lib/system-map'

/** Reveal stagger between capability rows. */
const CAPABILITY_STAGGER_MS = 120
/** The contact link follows its heading in. */
const CONTACT_CTA_DELAY_MS = 160

const pad = (n: number) => String(n).padStart(2, '0')

export default function Home() {
  const selected = getFeaturedProjects(3)
  const published = getPublishedProjects()
  const map = buildSystemMap(published)
  const mapProjects = published.map(({ slug, title, client, archiveCode, delivery, oneLiner, stack, capabilities, assets }) => ({
    slug,
    title,
    client,
    logo: assets.logoLight ?? assets.logoDark,
    archiveCode,
    delivery,
    oneLiner,
    stack: stack.slice(0, 4),
    capabilities,
  }))

  return (
    <>
      <ArchiveNav />
      <main id="main" tabIndex={-1} className="page-frame">
        <HeroScroll>
          <section className="hero">
            <div className="hero-meta mono" {...reveal('up')}>
              <span>NS / Archive / 2026</span>
              <span>Product / Design / Engineering</span>
            </div>
            <h1>
              <span>NorthStack</span>
              <span>Collective</span>
            </h1>
            <div className="hero-bottom mono">
              <span>Digital systems archive</span>
              <span>
                <ArrowDown size={13} aria-hidden="true" /> Scroll to explore
              </span>
            </div>
          </section>
        </HeroScroll>

        <section className="intro" data-reveal-eager {...reveal('up')}>
          <span className="mono"><SectionLabel number="01">Orientation</SectionLabel></span>
          <p>NorthStack Collective designs and engineers digital products, interfaces, and systems.</p>
        </section>

        <section className="work-index">
          <div className="section-kicker mono" {...reveal('up')}>
            <span><SectionLabel number="02">Selected work</SectionLabel></span>
            <span>Archive index</span>
          </div>
          <ProjectIndex projects={selected} variant="stage" />
          <Link href="/work" className="btn-link">
            View complete archive <ArrowDown size={14} aria-hidden="true" />
          </Link>
        </section>

        <section className="statement">
          <span className="mono"><SectionLabel number="03">Position</SectionLabel></span>
          <h2>
            <RevealMask>
              Useful things, <em>beautifully</em> considered.
            </RevealMask>
          </h2>
        </section>

        <section className="system-map">
          <div className="section-kicker mono" {...reveal('up')}>
            <span><SectionLabel number="04">System map</SectionLabel></span>
            <span>Relations / {pad(map.edges.length)}</span>
          </div>
          <SystemMap map={map} projects={mapProjects} />
          <p className="mono smap-footnote">Every project: TypeScript + React</p>
        </section>

        <section className="capabilities">
          <div className="section-kicker mono" {...reveal('up')}>
            <span><SectionLabel number="05">Services</SectionLabel></span>
            <span>How we work</span>
          </div>
          {capabilities.map(([number, title, body], index) => (
            <div className="capability" key={number} {...reveal('up', index * CAPABILITY_STAGGER_MS)}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </section>

        <section className="profile-preview" {...reveal('up')}>
          <span className="mono"><SectionLabel number="06">Profile</SectionLabel></span>
          <div>
            <h2>Between the idea and the interface.</h2>
            <p>
              NorthStack is a small, independent practice for people building the next useful thing. We work across the
              seams where product thinking, visual language, and engineering meet.
            </p>
            <Link href="/profile" className="btn-link">
              Read profile <ArrowDown size={14} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="statement">
          <span className="mono" {...reveal('up')}>
            <SectionLabel number="07">Contact</SectionLabel>
          </span>
          <h2>
            <RevealMask>
              Let&apos;s build something <em>worth keeping.</em>
            </RevealMask>
          </h2>
          <Link href="/contact" className="btn-link" {...reveal('up', CONTACT_CTA_DELAY_MS)}>
            Start a conversation <ArrowDown size={14} aria-hidden="true" />
          </Link>
        </section>
      </main>
      <ArchiveFooter />
    </>
  )
}
