import type { Capability } from './projects'

export const capabilityCopy: Record<Capability, string> = {
  accounts: 'Sign-up, login and different access levels for members, staff and owners. Each person only sees and does what their role allows.',
  payments: 'Online payments built into the product, such as monthly and yearly memberships. Payments are confirmed automatically, so access updates without anyone checking by hand.',
  commerce: 'A shop where customers browse products, choose options and place orders. Every order lands in an admin dashboard so the team can track and fulfil it.',
  booking: 'Forms that turn visitors into enquiries, such as bookings, quotes and consultation requests. Every request is saved and reaches the right person straight away.',
  cms: 'A private dashboard where your team updates pages, products, events or media without a developer. Changes go live the moment you publish them.',
  email: 'Automatic emails sent when something happens, like a confirmed booking or a received order. Each one carries your branding, so customers always know who it is from.',
  media: 'Safe, fast handling of photos, video and audio, from upload to display. Files are checked and delivered quickly, so pages stay light.',
  realtime: 'Features that update instantly without refreshing the page, like live chat. People see new messages the moment they are sent.',
  'live-data': 'Information that updates itself from another source, such as live gold prices or a property spreadsheet. The site always shows current figures without anyone editing pages.',
  seo: 'The behind-the-scenes setup that helps Google understand and rank your site. It covers page titles, link previews on social media, sitemaps and loading speed.',
  'brand-motion': 'A consistent visual system of colours, type and patterns, plus purposeful animation. It makes the site feel premium and recognisably yours.',
}

export const technologyCopy: Record<string, string> = {
  'next.js': 'The web framework most of our projects are built on. It makes pages load fast and helps them rank well in search.',
  vite: 'A lightweight build tool for fast, simple websites. We use it when a site does not need a server behind it.',
  supabase: 'The database and login system behind many of our platforms. It stores your content and users securely, with clear rules about who can see what.',
  appwrite: 'A backend platform that handles users, data and file storage. We used it to power a members-only platform with several access tiers.',
  cloudflare: 'A global network we use to store and deliver images, audio and video. Files load quickly for visitors anywhere while storage costs stay low.',
  paystack: 'An African payment provider that accepts cards and mobile money. We connect it so every payment is confirmed automatically and securely.',
  brevo: 'An email delivery service for automatic, branded emails. It makes sure confirmations and updates actually reach your customers\u2019 inboxes.',
  formspree: 'A simple service that receives website form submissions and forwards them by email. It is ideal when a site needs enquiries but not a full backend.',
  vercel: 'The hosting platform where our sites live online. It publishes every update in seconds and keeps sites fast worldwide.',
  motion: 'An animation library we use for smooth, purposeful movement. It brings pages to life without slowing them down.',
}
