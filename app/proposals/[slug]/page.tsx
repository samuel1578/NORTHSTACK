import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageFrame } from '@/components/public/archive-shell'
import { ProposalIntake } from '@/components/public/proposal/proposal-intake'
import { ProposalNotes } from '@/components/public/proposal/proposal-notes'
import { getProposal, getProposals, type ProposalProject } from '@/lib/proposals'
import { getContactLinks, site } from '@/lib/site'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return getProposals().map(({ slug }) => ({ slug }))
}

/** Unlisted: no indexing and no canonical address. It is also left out of the sitemap and every menu. */
export const metadata: Metadata = {
  title: 'Proposal & Discovery',
  description: 'A private project proposal prepared by Northstack Technologies.',
  robots: { index: false, follow: false },
}

const STEPS = [
  { title: 'Discovery', text: 'We agree the scope. Your answers below are the starting point.' },
  { title: 'Design', text: 'You see the look and the main screens before we build.' },
  { title: 'Build', text: 'We develop and test, and share progress as we go.' },
  { title: 'Handover', text: 'We launch, hand over the accounts and show you how to use them.' },
]

const NEXT = [
  { title: 'Review', text: 'We read your answers within 24 to 48 hours and ask about anything unclear.' },
  { title: 'Quote', text: 'You get the scope, price and timeline in writing for each project.' },
  { title: 'Kickoff call', text: 'Once you approve, we agree dates and start.' },
]

function Project({ project, number }: { project: ProposalProject; number: string }) {
  const titleId = `${project.anchor}-title`
  return (
    <section id={project.anchor} className="contact-section proposal-anchor" aria-labelledby={titleId}>
      <span className="mono accent-text">
        {number} / {project.label}
      </span>
      <h2 id={titleId} className="contact-h2">
        {project.title}
      </h2>
      <p className="contact-lede proposal-intro">{project.intro}</p>
      {project.banner && <p className="proposal-banner mono">{project.banner}</p>}

      <div className="proposal-commitments">
        <div>
          <h3 className="proposal-h3">{project.commitments.title}</h3>
          <p className="brief-intro">{project.commitments.intro}</p>
        </div>
        <dl>
          {project.commitments.items.map((item) => (
            <div key={item.title}>
              <dt>{item.title}</dt>
              <dd>{item.text}</dd>
            </div>
          ))}
        </dl>
      </div>

      {project.scope.map((group) => (
        <div className="proposal-scope" key={group.title}>
          <h3 className="proposal-h3">{group.title}</h3>
          <ul className="proposal-cards">
            {group.cards.map((card) => (
              <li key={card.title}>
                <h4>{card.title}</h4>
                <ul>
                  {card.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {project.price && (
        <div className="proposal-price">
          <strong>{project.price.value}</strong>
          <p>{project.price.note}</p>
        </div>
      )}
      <a className="contact-btn proposal-cta" href="#intake" data-intake={project.type}>
        Answer the {project.label} questions ↓
      </a>
    </section>
  )
}

export default async function ProposalPage({ params }: Props) {
  const { slug } = await params
  const proposal = getProposal(slug)
  if (!proposal) notFound()

  const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(proposal.date))
  const contacts = getContactLinks().filter(({ key }) => key === 'whatsapp' || key === 'email' || key === 'phone')

  return (
    <PageFrame>
      <div className="page-heading proposal-heading">
        <span className="mono">Prepared by Northstack Technologies · {date}</span>
        <h1>Proposal &amp; Discovery for {proposal.clientName ?? 'you'}</h1>
      </div>
      <div className="contact-hero">
        <p className="contact-lede">
          Two projects, one partner. Here is what we propose to build, how we will work together, and the questions we need answered
          to give you a firm quote.
        </p>
        <div className="contact-ctas">
          <a className="contact-btn is-solid" href="#intake">
            Answer the questions ↓
          </a>
          {proposal.projects.map((project) => (
            <a className="contact-btn" href={`#${project.anchor}`} key={project.anchor}>
              {project.label}
            </a>
          ))}
        </div>
      </div>

      <section className="contact-section" aria-labelledby="how-title">
        <span className="mono accent-text">01 / Process</span>
        <h2 id="how-title" className="contact-h2">
          How we work
        </h2>
        <ol className="proposal-steps">
          {STEPS.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
        <dl className="contact-studio">
          <div>
            <dt className="mono">Payment</dt>
            <dd>50% upfront, 50% on delivery. Final terms are set in your quote.</dd>
          </div>
          <div>
            <dt className="mono">Communication</dt>
            <dd>WhatsApp for quick updates, email for documents.</dd>
          </div>
          <div>
            <dt className="mono">Your contact</dt>
            <dd>
              Samuel Boateng, Lead Developer, {site.city}
            </dd>
          </div>
        </dl>
      </section>

      {proposal.projects.map((project, index) => (
        <Project key={project.type} project={project} number={String(index + 2).padStart(2, '0')} />
      ))}

      <section id="intake" className="contact-section proposal-anchor" aria-labelledby="intake-title">
        <span className="mono accent-text">04 / Your answers</span>
        <h2 id="intake-title" className="contact-h2">
          Ten questions each
        </h2>
        <p className="contact-lede proposal-intro">
          Send each form on its own, in any order. Drafts are saved on this device, so you can stop and finish later.
        </p>
        <ProposalIntake slug={proposal.slug} types={proposal.projects.map((project) => project.type)} />
      </section>

      <section className="contact-section" aria-labelledby="next-title">
        <span className="mono accent-text">05 / Next steps</span>
        <h2 id="next-title" className="contact-h2">
          After you send
        </h2>
        <ol className="proposal-steps">
          {NEXT.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
        <dl className="contact-studio">
          {contacts.map((link) => (
            <div key={link.key}>
              <dt className="mono">{link.label}</dt>
              <dd>
                <a href={link.href} {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                  {link.display}
                </a>
              </dd>
            </div>
          ))}
        </dl>
        <Link href="/work" className="btn-link">
          See our portfolio <span aria-hidden="true">↗</span>
        </Link>
      </section>

      <ProposalNotes slug={proposal.slug} />
    </PageFrame>
  )
}
