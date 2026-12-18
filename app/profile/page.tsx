import type { Metadata } from 'next'
import { PageFrame } from '@/components/public/archive-shell'
import { capabilities } from '@/lib/data'
import { pageMetadata } from '@/lib/site'

export const metadata: Metadata = pageMetadata({
  title: 'Profile',
  description: 'NorthStack Collective is an independent studio working between product design, engineering, and systems thinking.',
  path: '/profile',
})

export default function Profile() {
  return (
    <PageFrame eyebrow="03 / Profile" title="Between disciplines">
      <section className="statement">
        <h2>
          We work between product design, <em>engineering,</em> and systems thinking.
        </h2>
      </section>

      <section className="intro">
        <span className="mono">Profile / Approach</span>
        <p>NorthStack Collective is an independent practice for digital products with something to say and somewhere to go.</p>
      </section>

      <section className="capabilities">
        <div className="section-kicker mono">
          <span>Capabilities</span>
          <span>Selected practice areas</span>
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
        <span className="mono">Technologies</span>
        <div>
          <h2>Tools are a means, not a personality.</h2>
          <p>Next.js / React / TypeScript / Supabase / Appwrite / Vercel / Cloudflare R2 / Figma / Git</p>
        </div>
      </section>

      <section className="statement">
        <span className="mono">Working philosophy</span>
        <h2>
          Make the complex feel <em>obvious.</em>
        </h2>
      </section>
    </PageFrame>
  )
}
