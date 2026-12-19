import type { Metadata } from 'next'
import { ParticleMark } from '@/components/brand/particle-mark'
import { PageFrame } from '@/components/public/archive-shell'
import { QuoteBriefForm } from '@/components/public/quote-brief'
import { getContactLinks, localPhone, pageMetadata, site, whatsappGreeting, whatsappUrl } from '@/lib/site'

export const metadata: Metadata = pageMetadata({
  title: 'Contact',
  description: 'Start a project with NorthStack Collective in Accra. Send a brief for a fixed quote, or reach us on WhatsApp.',
  path: '/contact',
})

type Channel = { key: string; label: string; value: string; note: string; href: string; external: boolean }

const FAQ: Array<{ q: string; a: string }> = [
  {
    q: 'How much does a website cost?',
    a: 'Every project is quoted on its scope: pages, features and integrations. Send the brief and you get an exact, fixed number in writing.',
  },
  { q: 'How do payments work?', a: 'Payment terms and milestones are set out in your written quote before any work starts.' },
  { q: 'Do you work with clients outside Accra?', a: 'Yes. Most projects run on WhatsApp and video calls, wherever you are.' },
  { q: "Who owns the site when it's done?", a: 'You do. We hand over the code, accounts and a guide for your team.' },
  { q: 'Can you take over or fix an existing site?', a: 'Yes. Pick "Redesign / fix" in the brief and paste the link.' },
]

function getChannels(): Channel[] {
  const { contact } = site
  const links = getContactLinks()
  const channels: Channel[] = []
  const wa = whatsappUrl(whatsappGreeting)
  if (wa && contact.whatsapp) {
    channels.push({
      key: 'whatsapp',
      label: contact.whatsappName ? `WhatsApp · ${contact.whatsappName}` : 'WhatsApp',
      value: localPhone(contact.whatsapp),
      note: 'Fastest route. Chat with Samuel Boateng, Lead Developer, about scope, timelines and tech.',
      href: wa,
      external: true,
    })
  }
  const phone = links.find((link) => link.key === 'phone')
  if (phone) {
    channels.push({ key: 'phone', label: 'Call', value: phone.display, note: site.hours, href: phone.href, external: false })
  }
  if (contact.email) {
    channels.push({
      key: 'email',
      label: 'Email',
      value: contact.email,
      note: 'Documents, RFPs and anything with attachments.',
      href: `mailto:${contact.email}?subject=Project%20enquiry`,
      external: false,
    })
  }
  return channels
}

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

export default function Contact() {
  const channels = getChannels()
  const chatUrl = whatsappUrl(whatsappGreeting)

  return (
    <PageFrame
      eyebrow="05 / Correspondence"
      title="Start a project"
      aside={<ParticleMark className="contact-mark" label="NorthStack N mark" />}
    >
      <div className="contact-hero">
        <p className="contact-lede">
          Tell us what you&apos;re building. Send the brief below and we reply within one working day with questions or a
          fixed quote. In a hurry? WhatsApp us.
        </p>
        <div className="contact-hero-side">
          <div className="contact-ctas">
            <a className="contact-btn is-solid" href="#brief">
              Get a quote ↓
            </a>
            {chatUrl && (
              <a className="contact-btn" href={chatUrl} {...external}>
                WhatsApp now ↗
              </a>
            )}
          </div>
          <span className={`mono contact-status ${site.availability.open ? 'accent-text' : 'muted-text'}`}>
            ● {site.availability.label}
          </span>
        </div>
      </div>

      {channels.length > 0 && (
        <section className="contact-section" aria-labelledby="channels-title">
          <div className="section-kicker mono">
            <h2 id="channels-title" className="contact-kicker-title">
              01 / Open channels
            </h2>
            <span>{site.replyNote}</span>
          </div>
          <ul className="contact-channels">
            {channels.map((channel) => (
              <li key={channel.key}>
                <a className="channel-card" href={channel.href} {...(channel.external ? external : {})}>
                  <span className="channel-label mono">
                    <span>{channel.label}</span>
                    <span aria-hidden="true">↗</span>
                  </span>
                  <span className="channel-value">{channel.value}</span>
                  <span className="channel-note">{channel.note}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="brief" className="contact-brief" aria-labelledby="brief-title">
        <div className="brief-aside">
          <span className="mono accent-text">02 / Project brief</span>
          <h2 id="brief-title" className="contact-h2">
            Get a quote
          </h2>
          <p className="brief-intro">Five minutes. The more you tell us, the tighter the quote.</p>
          <ol className="brief-steps-list">
            <li>
              <span className="mono">01</span>You send the brief
            </li>
            <li>
              <span className="mono">02</span>We reply within 1 working day with questions or a short call
            </li>
            <li>
              <span className="mono">03</span>You get a fixed quote, scope and timeline in writing
            </li>
          </ol>
        </div>
        <QuoteBriefForm />
      </section>

      <section className="contact-section contact-faq" aria-labelledby="faq-title">
        <div>
          <span className="mono accent-text">03 / Questions</span>
          <h2 id="faq-title" className="contact-h2">
            Before you ask
          </h2>
        </div>
        <div className="faq-list">
          {FAQ.map((item) => (
            <details className="faq-item" key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <dl className="contact-studio">
        <div>
          <dt className="mono">Studio</dt>
          <dd>
            {site.city}, {site.country} · GMT
          </dd>
        </div>
        <div>
          <dt className="mono">Hours</dt>
          <dd>{site.hours}</dd>
        </div>
        {site.contact.github && (
          <div>
            <dt className="mono">Elsewhere</dt>
            <dd>
              <a href={site.contact.github} {...external}>
                GitHub ↗
              </a>
            </dd>
          </div>
        )}
      </dl>

      {chatUrl && (
        <div className="contact-wa-bar">
          <a className="contact-btn is-solid" href={chatUrl} {...external}>
            Chat on WhatsApp ↗
          </a>
        </div>
      )}
    </PageFrame>
  )
}
