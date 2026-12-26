import type { ProjectType } from '@/lib/proposal-forms'

/* Client proposals. Each one is an unlisted page at /proposals/<slug>. Everything here is shown to the client. */

export type ScopeCard = { title: string; items: string[] }
export type ProposalProject = {
  type: ProjectType
  anchor: string
  label: string
  title: string
  intro: string
  /** A strip shown across the project, such as the demo banner. */
  banner?: string
  commitments: { title: string; intro: string; items: Array<{ title: string; text: string }> }
  scope: Array<{ title: string; cards: ScopeCard[] }>
  price?: { value: string; note: string }
}
export type Proposal = {
  slug: string
  /** Set this once you know it. While null, the page addresses the client as "you". */
  clientName: string | null
  /** ISO date. */
  date: string
  projects: ProposalProject[]
}

const proposals: Proposal[] = [
  {
    slug: 'crypto-and-legal-2026',
    clientName: null,
    date: '2026-12-26',
    projects: [
      {
        type: 'crypto_academic',
        anchor: 'project-a',
        label: 'Project A',
        title: 'Academic crypto platform',
        intro:
          'A complete investment and case-tracking platform for your school project. It works like the real thing, using test bitcoin that has no monetary value.',
        banner: 'Demo — Testnet only',
        commitments: {
          title: 'Secure by design',
          intro: 'These rules are fixed. They keep the project safe to demonstrate and easy to defend in front of a panel.',
          items: [
            { title: 'Bitcoin testnet only', text: 'No mainnet, no real funds and no real wallet addresses. A demo banner stays visible across the portal.' },
            {
              title: 'Auditable deposits',
              text: 'Each deposit is checked on the blockchain: the transaction ID gives the amount and confirmations.',
            },
            {
              title: 'Protects against insider fraud',
              text: 'Admins approve or reject deposits. They can never enter or edit an amount.',
            },
            { title: 'Honest balances', text: 'Balances equal confirmed deposits and nothing else. The platform shows no returns, profit or yield.' },
            {
              title: 'Responsible case tracking',
              text: 'The recovery module records scam reports and points users to official channels. It charges no recovery fee and promises no recovery.',
            },
          ],
        },
        scope: [
          {
            title: 'What users get',
            cards: [
              { title: 'Public site', items: ['Landing page and how it works', 'Plans, about and FAQ', 'Contact and recovery information'] },
              { title: 'Accounts', items: ['Sign-up with email verification', 'Login with an authenticator app code', 'Password reset and profile'] },
              {
                title: 'Dashboard',
                items: ['Confirmed and pending deposits', 'Recent activity', 'Clear status: Pending, Confirming, Approved or Rejected'],
              },
              {
                title: 'Investing',
                items: [
                  'Pick a plan and get a unique testnet address with a QR code',
                  'Submit the transaction ID for an automatic check',
                  'Admin approval, then an email and in-app update',
                ],
              },
              { title: 'Transaction history', items: ['Every deposit in one list', 'Links to a public blockchain explorer', 'Filters'] },
              { title: 'Recovery cases', items: ['Report an incident and get a case number', 'Track its status', 'Receive updates'] },
              { title: 'Notifications', items: ['Email and in-app', 'Deposit and case updates', 'Security events'] },
              { title: 'Look and feel', items: ['Modern, premium fintech design', 'Dark and light mode', 'Polished loading, empty and error screens'] },
            ],
          },
          {
            title: 'What admins get',
            cards: [
              { title: 'Content', items: ['Edit the hero, about, how-it-works and FAQ', 'Edit contact details and social links'] },
              {
                title: 'Plans',
                items: ['Create, edit and archive', 'Minimum and maximum limits', 'Required confirmations', 'Maintenance mode to pause deposits'],
              },
              { title: 'Deposit queue', items: ['On-chain amount, read-only', 'Approve or reject with a required note', 'Filters'] },
              {
                title: 'Users',
                items: ['View, suspend or reactivate', 'Reset two-factor login, with a log entry', 'No impersonation and no balance edits'],
              },
              { title: 'Recovery cases', items: ['New, Reviewing, Referred, Closed', 'Assignment and internal notes', 'Updates to the user'] },
              { title: 'Roles and audit', items: ['Super Admin and Reviewer', 'Two-factor login for every admin', 'Audit log that can only be added to', 'Editable email templates'] },
              {
                title: 'Locked by design',
                items: ['Balances and amounts', 'The network', 'Deleting transactions or audit entries'],
              },
            ],
          },
        ],
      },
      {
        type: 'legal_site',
        anchor: 'project-b',
        label: 'Project B',
        title: 'Law practice website',
        intro:
          "A website for your uncle's practice in Ghana that shows who he is, what he handles and how to book a consultation. The design is original, in the spirit of the reference you shared.",
        commitments: {
          title: 'The direction',
          intro: 'What we carry over from the style you like, and what we do better.',
          items: [
            { title: 'A classic legal look', text: 'Deep navy with muted gold, elegant serif headings, clean body text and a crest-style logo.' },
            { title: 'Easy to act on', text: 'Contact details at the top, clear practice area cards, a tabbed FAQ and a consultation form on the page.' },
            { title: 'Real, not stock', text: 'His own photograph and biography. No filler statistics and no generic testimonials.' },
            { title: 'Fast and accessible', text: 'Quick on mobile data, readable for everyone, with the same contact details on every page.' },
            {
              title: 'Within the rules',
              text: "Copy will follow Ghana's legal profession advertising and conduct rules. No promises about outcomes, and testimonials only if permitted.",
            },
          ],
        },
        scope: [
          {
            title: 'What is included',
            cards: [
              { title: 'Pages', items: ['Home', 'About, with the lawyer’s profile', 'Practice areas, one page each', 'Consultation', 'Contact'] },
              {
                title: 'Consultation form',
                items: ['Matter type and a short description', 'Phone, video or in person', 'Availability', 'Consent checkbox', 'Sent to email and WhatsApp'],
              },
              { title: 'Delivery', items: ['Design and build', 'Deployment', 'Handover'] },
            ],
          },
        ],
        price: { value: 'GHS 3,000', note: 'Indicative, for design, build, deployment and handover. The final figure comes in your written quote.' },
      },
    ],
  },
]

export const getProposals = () => proposals
export const getProposal = (slug: string) => proposals.find((proposal) => proposal.slug === slug)
