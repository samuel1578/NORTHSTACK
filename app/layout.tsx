import type { Metadata, Viewport } from 'next'
import { DM_Mono, Space_Grotesk } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { defaultTitle, openGraphDefaults, site } from '@/lib/site'
import { themeInitScript } from '@/lib/theme'
import { RevealObserver } from '@/components/public/reveal-observer'
import { VisitBeacon } from '@/components/public/visit-beacon'
import './globals.css'

const sans = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
})

const mono = DM_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: defaultTitle, template: `%s — ${site.name}` },
  description: site.description,
  applicationName: site.name,
  openGraph: { ...openGraphDefaults, title: defaultTitle, description: site.description, url: '/' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#1B1B1B' },
    { media: '(prefers-color-scheme: light)', color: '#FDF6E8' },
  ],
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-theme-pref="dark"
      className={`${sans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        {children}
        <RevealObserver />
        <VisitBeacon />
        <Analytics />
      </body>
    </html>
  )
}
