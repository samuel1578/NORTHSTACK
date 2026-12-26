import type { Metadata } from 'next'
import { PageFrame } from '@/components/public/archive-shell'
import { getContactLinks, pageMetadata, site } from '@/lib/site'

export const metadata: Metadata = pageMetadata({
  title: 'Privacy',
  description: 'What NorthStack Collective collects when you visit this site or send a brief, why, and how long we keep it.',
  path: '/privacy',
})

export default function Privacy() {
  const contacts = getContactLinks().filter(({ key }) => key === 'email' || key === 'whatsapp')

  return (
    <PageFrame eyebrow="Privacy" title="Your data">
      <div className="privacy">
        <p className="contact-lede">
          This page explains what {site.name} collects when you use this site, why, and how long we keep it. We don&apos;t sell
          your data or use it for advertising.
        </p>

        <section>
          <h2>When you visit</h2>
          <p>We keep our own log of visits to our public pages. For each visit we record:</p>
          <ul>
            <li>your IP address</li>
            <li>your approximate location, worked out from that address: country, region, city and time zone</li>
            <li>the pages you open and when, how long you stay and how far you scroll</li>
            <li>the site that sent you here, and any campaign labels in the link</li>
            <li>your browser, operating system, device type, language, and screen and window size</li>
            <li>that you clicked a WhatsApp, email or phone link, but not what you write or say</li>
            <li>a random number that groups the pages you open until you close or reload the tab</li>
          </ul>
          <p>
            We use this to see how the site is used, improve it, and spot abuse and automated traffic. The log uses no
            cookies and saves nothing in your browser.
          </p>
          <p>
            <strong>How long we keep it:</strong> we erase IP addresses after 30 days and delete the whole record after 90
            days. The clean-up runs once a day.
          </p>
        </section>

        <section>
          <h2>Vercel Analytics</h2>
          <p>
            We also use Vercel Web Analytics to count page views. It receives the page address, the site that sent you, and
            general details such as your country, browser and device type. Vercel describes how it handles this in its{' '}
            <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noopener noreferrer">
              analytics privacy notice
            </a>
            .
          </p>
        </section>

        <section>
          <h2>When you send a brief</h2>
          <p>If you use the form on our contact page, we store:</p>
          <ul>
            <li>your name, WhatsApp number and how you want us to reply, plus your business and email if you give them</li>
            <li>what you tell us about the project: services, features, budget, timeline, description and links</li>
            <li>your browser details, and a scrambled (hashed) form of your IP address that we use to limit repeat messages</li>
            <li>whether the message looked like spam</li>
            <li>when we opened it, our own notes and its status, and whether our emails about it were sent</li>
          </ul>
          <p>
            We use this to reply to you, prepare a quote and stop spam. We have not set a fixed deletion date for briefs.
            Contact us if you want yours removed.
          </p>
        </section>

        <section>
          <h2>When you answer a proposal form</h2>
          <p>If we send you a proposal page and you use its forms, we store:</p>
          <ul>
            <li>your answers, including any contact details in them, and the files you choose to upload</li>
            <li>your browser details, and a scrambled (hashed) form of your IP address that we use to limit repeat messages</li>
          </ul>
          <p>
            We use this to prepare your quote and plan the work. Files are kept in private storage. Drafts, meeting notes and your
            last reference number stay in your browser and are not sent to us. We have not set a fixed deletion date for
            submitted answers. Contact us if you want yours removed.
          </p>
        </section>

        <section>
          <h2>Your theme choice</h2>
          <p>If you pick a light, dark or system theme, your browser remembers it on your device. It is not sent to us.</p>
        </section>

        <section>
          <h2>Who processes it</h2>
          <ul>
            <li>
              <strong>Vercel</strong> hosts this site and provides the analytics above.
            </li>
            <li>
              <strong>Supabase</strong> stores our visit log, the briefs you send, and proposal answers and files.
            </li>
            <li>
              <strong>Brevo</strong> delivers the emails about your brief: one to us, and a confirmation to you if you give an
              email address. It also sends us your proposal answers.
            </li>
          </ul>
          <p>These companies may handle data outside {site.country}.</p>
        </section>

        <section>
          <h2>Contact us</h2>
          <p>Ask us what we hold about you, or ask us to correct or delete it:</p>
          <ul>
            {contacts.map((link) => (
              <li key={link.key}>
                {link.label}: <a href={link.href}>{link.display}</a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PageFrame>
  )
}
