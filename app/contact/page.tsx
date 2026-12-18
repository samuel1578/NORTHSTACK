import type { Metadata } from 'next'
import { ArrowUpRight } from 'lucide-react'
import { PageFrame } from '@/components/public/archive-shell'
import { getContactLinks, pageMetadata, site } from '@/lib/site'

export const metadata: Metadata = pageMetadata({
  title: 'Contact',
  description: `Start a conversation with Northstack Collective, a product design and engineering studio in ${site.city}, ${site.country}.`,
  path: '/contact',
})

export default function Contact() {
  const links = getContactLinks()

  return (
    <PageFrame eyebrow="05 / Correspondence" title="Contact">
      <section className="statement">
        <h2>
          Let&apos;s build something <em>worth keeping.</em>
        </h2>
      </section>

      <section className="profile-preview">
        <span className="mono">Open channels</span>
        <div>
          <p>For new projects, collaborations, or just a good conversation about the future of interfaces.</p>
          {links.map((link) => (
            <a
              className="btn-link"
              href={link.href}
              key={link.key}
              {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {link.label} / {link.display}
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      <section className="intro">
        <span className="mono">Location / Availability</span>
        <p>
          {site.city}, {site.country}
          <br />
          <span className={site.availability.open ? 'accent-text' : 'muted-text'}>● {site.availability.label}</span>
        </p>
      </section>
    </PageFrame>
  )
}
