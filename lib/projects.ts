// Generated for NorthStack Collective from each client's repository (18 Dec 2026).
// Facts are taken from the client codebases and their docs. Do not add claims that aren't here.

export type ProjectGroup = 'platform' | 'commerce' | 'cms' | 'corporate'
export type Delivery = 'live' | 'in-build'
export type Tier = 'flagship' | 'standard' | 'short'

export const projectGroups: { value: ProjectGroup; label: string }[] = [
  { value: 'platform', label: 'Platforms' },
  { value: 'commerce', label: 'Commerce' },
  { value: 'cms', label: 'Websites + CMS' },
  { value: 'corporate', label: 'Corporate' },
]

export type Capability =
  | 'accounts' | 'payments' | 'commerce' | 'booking' | 'cms' | 'email'
  | 'media' | 'realtime' | 'live-data' | 'seo' | 'brand-motion'

export const capabilityLabels: Record<Capability, string> = {
  accounts: 'Accounts & roles',
  payments: 'Payments',
  commerce: 'Commerce',
  booking: 'Booking & leads',
  cms: 'Content admin',
  email: 'Transactional email',
  media: 'Media pipelines',
  realtime: 'Realtime',
  'live-data': 'Live data',
  seo: 'Technical SEO',
  'brand-motion': 'Brand & motion systems',
}

/** One UI screenshot of the delivered site, with its pixel size. */
export type Shot = { src: string; width: number; height: number }

export type Project = {
  id: string; slug: string; archiveCode: string; order: number
  title: string; client: string; sector: string; location?: string
  period: string; url?: string
  group: ProjectGroup; delivery: Delivery; tier: Tier
  status: 'draft' | 'published' | 'archived'; featured: boolean
  oneLiner: string; tags: string[]
  capabilities: Capability[]
  delivered: { label: string; detail: string }[]
  stack: string[]; howNotes: string[]
  proof: { value: string; label: string }[]
  accent: string
  assets: { cover?: string; coverWidth?: number; coverHeight?: number; logoLight?: string; logoDark?: string; loop?: string; shots: { desktop: Shot[]; mobile: Shot[] } }
}

export const projects: Project[] = [
  {
    // TODO(samuel): add UI screenshot shots (see pack README)
    id: "pleasuredrome", slug: "pleasuredrome", archiveCode: "NS-002", order: 1,
    title: "PleasureDrome", client: "PleasureDrome™", sector: "Private social club & community", location: "Ghana",
    period: "Mar 2026 – present", url: "https://www.pdrome.org",
    group: "platform", delivery: "live", tier: "flagship",
    status: 'published', featured: true,
    oneLiner: "A tier-gated private members’ platform, from application to paid membership, run by curators.",
    tags: ["Membership platform", "Payments", "Curator CMS"],
    capabilities: ["accounts", "payments", "cms", "email", "realtime", "media"],
    delivered: [
      { label: "Public site", detail: "Home, About, Events, Gallery, Marketplace and Contact pages." },
      { label: "Onboarding", detail: "A 4-step application (personal details, agreements, interests, review) and a waiting room until a curator approves." },
      { label: "Membership", detail: "Four tiers (Nexus, Circle, Inner Circle, Curator), each with its own theme, routes and features." },
      { label: "Member area", detail: "Real-time chat rooms with reactions, a moderated marketplace, an exclusive content vault, a welfare hub, an inbox and a message-a-curator feature." },
      { label: "Curator panel", detail: "Member directory, verification queue, tier navigator, an event builder with 6 experience templates, popup and broadcast announcements, an activity log, an events calendar, and marketplace and chat moderation." },
      { label: "Payments", detail: "Paystack monthly and annual memberships with a verified webhook and billing dates." },
      { label: "Loyalty", detail: "Drome Points: an append-only ledger, points for payments, attendance, birthdays, anniversaries and referrals, a rewards catalogue and voucher redemption." },
      { label: "Account lifecycle", detail: "Curator-led account deletion with a 30-day recovery window and automated cleanup." },
      { label: "Email & docs", detail: "8 transactional email types and 3 user manuals (Circle, Inner Circle, Curator)." },
    ],
    stack: ["Next.js", "React", "TypeScript", "Appwrite", "Cloudflare R2", "Paystack", "Brevo", "Vercel Cron", "Vitest"],
    howNotes: ["Access is enforced per tier and per role, not just hidden in the navigation.", "Media is served through signed proxy routes, so storage IDs are never exposed.", "Payments are confirmed by a webhook that verifies HMAC-SHA512 signatures.", "Delivered across 10+ documented sprints."],
    proof: [{ value: "4", label: "membership tiers" }, { value: "8", label: "email types" }, { value: "3", label: "user manuals" }, { value: "6", label: "event templates" }],
    accent: "#c8344a",
    assets: { cover: "/work/pleasuredrome/cover.webp", coverWidth: 1375, coverHeight: 696, logoLight: "/work/pleasuredrome/logo-light.png", logoDark: "/work/pleasuredrome/logo-dark.png", shots: { desktop: [], mobile: [] } },
  },
  {
    id: "hammah", slug: "hammah", archiveCode: "NS-006", order: 2,
    title: "SL by Hammah", client: "SL by Hammah", sector: "Premium African fashion", location: "Ghana",
    period: "Aug 2026 – present", url: "https://www.hammah.store",
    group: "commerce", delivery: "live", tier: "flagship",
    status: 'published', featured: true,
    oneLiner: "An editorial fashion storefront where orders start online and continue on WhatsApp, with a members’ area for “Hamatees”.",
    tags: ["Fashion commerce", "WhatsApp ordering", "Product CMS"],
    capabilities: ["accounts", "commerce", "cms", "email", "media"],
    delivered: [
      { label: "Storefront", detail: "Home, Shop, Collections (Collection 001: 8 trouser designs), product pages, Our Story, The Hammah Legacy, size guide, delivery, returns, order tracking and legal pages." },
      { label: "Accounts", detail: "Email and Google sign-in, birthday enrolment, profile, saved pieces and order history." },
      { label: "Ordering", detail: "The customer submits delivery details (region, landmark, GhanaPost GPS), the order is stored, and a prefilled WhatsApp conversation continues it." },
      { label: "Admin", detail: "Products and variants, collections, categories, homepage curation, CTAs, size guides, a media library, orders and notification recipients." },
      { label: "Email", detail: "Transactional and birthday emails." },
    ],
    stack: ["Next.js", "React", "TypeScript", "Supabase", "Cloudflare R2", "Brevo", "Motion", "Swiper", "Zod"],
    howNotes: ["Ordering is request-based on purpose: it fits how the brand already sells, by conversation.", "Catalogue pages are statically generated and revalidated, so they load fast and update when the admin publishes.", "Media is stored on R2 and reference-checked, so images in use can’t be deleted."],
    proof: [{ value: "64", label: "pre-rendered pages" }, { value: "8", label: "launch designs" }],
    accent: "#3f5a8f",
    assets: { cover: "/work/hammah/cover.webp", coverWidth: 1600, coverHeight: 900, logoLight: "/work/hammah/logo-light.png", logoDark: "/work/hammah/logo-dark.png", shots: { desktop: [{ src: "/work/hammah/shots/desktop/01.webp", width: 1375, height: 868 }, { src: "/work/hammah/shots/desktop/02.webp", width: 1375, height: 868 }, { src: "/work/hammah/shots/desktop/03.webp", width: 1375, height: 868 }], mobile: [{ src: "/work/hammah/shots/mobile/01.webp", width: 485, height: 992 }, { src: "/work/hammah/shots/mobile/02.webp", width: 485, height: 992 }, { src: "/work/hammah/shots/mobile/03.webp", width: 485, height: 992 }] } },
  },
  {
    id: "2nd-wave", slug: "2nd-wave", archiveCode: "NS-007", order: 3,
    title: "2ND WAVE Laundry", client: "2nd Wave Laundry Services", sector: "Laundry & garment care", location: "Ashaiman & Katamanso, Ghana",
    period: "Oct 2026 – Nov 2026", url: "https://www.2ndwavelaundry.com",
    group: "cms", delivery: "live", tier: "flagship",
    status: 'published', featured: true,
    oneLiner: "A laundry brand website with online pickup booking and the operations admin behind it.",
    tags: ["Pickup booking", "Operations admin", "Email system"],
    capabilities: ["accounts", "booking", "cms", "email"],
    delivered: [
      { label: "Public site", detail: "Home, 11 services, How it works, 3 branch pages, About, Contact, Gallery, FAQs, Blog and Reviews." },
      { label: "Booking", detail: "A 4-step pickup request with photo upload, quote and commercial enquiry forms, reviews and newsletter interest." },
      { label: "Admin", detail: "Invited staff with 2 roles. Bookings (status flow, notes, photos, cancellation), enquiries, review moderation, website content (services, locations, gallery, blog, FAQs, promotions) with draft, publish and archive, a media library, staff and alert recipients." },
      { label: "Email system", detail: "An outbox with a background worker, retry, resend and a delivery log, plus branded templates for each event." },
      { label: "Experience", detail: "System, light and dark themes, focus management, a skip link and reduced-motion support." },
    ],
    stack: ["Next.js", "React", "TypeScript", "Supabase", "Brevo", "Motion"],
    howNotes: ["Database row-level security means staff can only read their own profile, and roles are never trusted from the browser.", "Email goes through an outbox, so a provider outage delays messages but never loses them.", "Database migrations are tested in CI against an embedded Postgres (PGlite)."],
    proof: [{ value: "496", label: "automated tests" }, { value: "11", label: "services" }, { value: "3", label: "branches" }],
    accent: "#0a7bc4",
    assets: { cover: "/work/2nd-wave/cover.webp", coverWidth: 1536, coverHeight: 1024, logoLight: "/work/2nd-wave/logo-light.png", loop: "/work/2nd-wave/loop.mp4", shots: { desktop: [{ src: "/work/2nd-wave/shots/desktop/01.webp", width: 1375, height: 868 }, { src: "/work/2nd-wave/shots/desktop/02.webp", width: 1375, height: 868 }, { src: "/work/2nd-wave/shots/desktop/03.webp", width: 1375, height: 868 }], mobile: [{ src: "/work/2nd-wave/shots/mobile/01.webp", width: 485, height: 992 }, { src: "/work/2nd-wave/shots/mobile/02.webp", width: 485, height: 992 }, { src: "/work/2nd-wave/shots/mobile/03.webp", width: 485, height: 992 }] } },
  },
  {
    id: "deep-rock", slug: "deep-rock", archiveCode: "NS-005", order: 4,
    title: "Deep Rock Mining", client: "Deep Rock Mining Co. Ltd", sector: "Gold trading & mining", location: "Accra, Ghana",
    period: "Aug 2026 – Nov 2026", url: "https://deeprockminingh.com",
    group: "corporate", delivery: "live", tier: "standard",
    status: 'published', featured: false,
    oneLiner: "A premium corporate site for a Ghanaian gold company, with a live gold-price feed.",
    tags: ["Corporate website", "Live market data", "Brand system"],
    capabilities: ["live-data", "seo", "brand-motion"],
    delivered: [
      { label: "Pages", detail: "Home, About, Leadership, Mission/Vision/Values, 8 service pages, Sustainability, CSR projects, News, Gallery, Contact and legal pages." },
      { label: "Live market data", detail: "A gold-price widget that refreshes every 5 minutes and announces changes to screen readers." },
      { label: "Reach", detail: "A WhatsApp partnership CTA, plus sitemap, robots, web manifest and llms.txt." },
      { label: "Brand & motion", detail: "A documented design system (copper palette, display and body typefaces, Adinkra patterns) and motion system (viewport reveals, reduced-motion first)." },
    ],
    stack: ["Next.js", "React", "TypeScript", "Framer Motion", "Swiper", "Vercel"],
    howNotes: ["Market data is cached on the server, so the upstream provider is never called once per visitor.", "All content lives in typed modules, so copy changes are type-checked."],
    proof: [{ value: "8", label: "service pages" }, { value: "5 min", label: "live gold price refresh" }],
    accent: "#f0643a",
    assets: { cover: "/work/deep-rock/cover.webp", coverWidth: 1200, coverHeight: 776, logoLight: "/work/deep-rock/logo-light.png", shots: { desktop: [{ src: "/work/deep-rock/shots/desktop/01.webp", width: 1375, height: 868 }, { src: "/work/deep-rock/shots/desktop/02.webp", width: 1375, height: 868 }, { src: "/work/deep-rock/shots/desktop/03.webp", width: 1375, height: 868 }], mobile: [{ src: "/work/deep-rock/shots/mobile/01.webp", width: 485, height: 992 }, { src: "/work/deep-rock/shots/mobile/02.webp", width: 485, height: 992 }, { src: "/work/deep-rock/shots/mobile/03.webp", width: 485, height: 992 }] } },
  },
  {
    // TODO(samuel): Logo: the repo logo is only 114×105. Samuel to supply a larger one as public/work/gpcc/logo-light.png. Until then the cover shows no logo chip.
    id: "gpcc", slug: "gpcc", archiveCode: "NS-003", order: 5,
    title: "Global Peace Christian Centre", client: "Global Peace Christian Centre (GPCC)", sector: "Church", location: "Accra, Ghana",
    period: "Apr 2026 – present", url: "https://www.gpcconline.org",
    group: "cms", delivery: "live", tier: "standard",
    status: 'published', featured: false,
    oneLiner: "A church website with an admin the team uses to run events, sermons, the gallery, testimonies and pledges.",
    tags: ["Church website", "Content admin", "SEO"],
    capabilities: ["cms", "seo", "media"],
    delivered: [
      { label: "Public site", detail: "Home, an About hub (who we are, beliefs, history, leadership, president’s profile, community journey timeline, testimonies), Ministries, Events with detail pages, a Media centre (sermons, publications), a Gallery with lightbox and Contact." },
      { label: "Admin", detail: "Events, sermons, gallery albums and spotlight, testimonies, pledges, newsletter and feedback, with validated image uploads." },
      { label: "SEO programme", detail: "A 20-point technical audit, then sitemap, robots and metadata, plus an llms.txt that tells GPCC apart from organisations with the same acronym." },
    ],
    stack: ["Next.js", "React", "TypeScript", "Supabase", "Cloudflare", "dnd-kit", "Zustand", "Swiper"],
    howNotes: ["Upload checks verify each file’s real image type and enforce size limits on the server.", "The admin can reorder content by drag and drop."],
    proof: [{ value: "7", label: "admin content areas" }, { value: "20", label: "point SEO audit" }],
    accent: "#b00a0a",
    assets: { cover: "/work/gpcc/cover.webp", coverWidth: 1375, coverHeight: 868, shots: { desktop: [{ src: "/work/gpcc/shots/desktop/01.webp", width: 1375, height: 868 }, { src: "/work/gpcc/shots/desktop/02.webp", width: 1375, height: 868 }, { src: "/work/gpcc/shots/desktop/03.webp", width: 1375, height: 868 }], mobile: [{ src: "/work/gpcc/shots/mobile/01.webp", width: 485, height: 992 }, { src: "/work/gpcc/shots/mobile/02.webp", width: 485, height: 992 }, { src: "/work/gpcc/shots/mobile/03.webp", width: 485, height: 992 }] } },
  },
  {
    // TODO(samuel): Domain: repo uses www.brytwin.consulting; Samuel mentioned brytwin.construction. Confirm before launch.
    id: "brytwin", slug: "brytwin", archiveCode: "NS-001", order: 6,
    title: "BryTwin Homes & Construction", client: "Brytwin Homes & Construction Limited", sector: "Real estate & construction", location: "Ghana",
    period: "Oct 2025 – Sep 2026", url: "https://www.brytwin.consulting",
    group: "corporate", delivery: "live", tier: "standard",
    status: 'published', featured: false,
    oneLiner: "A property and construction website with live listings the client manages from a Google Sheet.",
    tags: ["Property listings", "Booking", "Technical SEO"],
    capabilities: ["booking", "seo", "live-data"],
    delivered: [
      { label: "Public site", detail: "Home with a featured property, About, Services, Properties, Gallery and Contact." },
      { label: "Listings", detail: "Pulled live from the client’s Google Sheet, with Google Drive photos and video as embeds, a slideshow viewer and price currency conversion." },
      { label: "Lead capture", detail: "A site-wide consultation booking modal and a contact form with a honeypot spam filter, plus a Call/WhatsApp chooser." },
      { label: "Technical SEO", detail: "Per-page Open Graph, Twitter and canonical tags, JSON-LD, a favicon set, sitemap and robots." },
      { label: "Handover", detail: "A client README and a weekly dependency audit in CI." },
    ],
    stack: ["Vite", "React", "TypeScript", "React Router", "React Hook Form", "Zod", "Tailwind CSS", "Radix UI", "Formspree", "Vercel"],
    howNotes: ["No backend to run: the client edits a spreadsheet and the site updates.", "Google Drive links are turned into embeddable images and video when the page renders."],
    proof: [{ value: "6", label: "pages" }, { value: "1", label: "spreadsheet the client controls" }],
    accent: "#e30613",
    assets: { cover: "/work/brytwin/cover.webp", coverWidth: 1600, coverHeight: 840, logoLight: "/work/brytwin/logo-light.png", shots: { desktop: [{ src: "/work/brytwin/shots/desktop/01.webp", width: 1375, height: 868 }, { src: "/work/brytwin/shots/desktop/02.webp", width: 1375, height: 868 }], mobile: [{ src: "/work/brytwin/shots/mobile/01.webp", width: 485, height: 992 }, { src: "/work/brytwin/shots/mobile/02.webp", width: 485, height: 992 }] } },
  },
  {
    // TODO(samuel): In build: no "Visit site" link until launch. Add proof numbers at launch.
    id: "reset-to-sovereignty", slug: "reset-to-sovereignty", archiveCode: "NS-008", order: 7,
    title: "Reset to Sovereignty", client: "Reset to Sovereignty", sector: "Wellness & coaching",
    period: "Nov 2026 – present",
    group: "platform", delivery: "in-build", tier: "standard",
    status: 'published', featured: false,
    oneLiner: "An audio-first wellness platform with free listening, tiered courses and coaching, all editable by the owner.",
    tags: ["Audio platform", "Courses", "Owner CMS"],
    capabilities: ["accounts", "cms", "email", "media"],
    delivered: [
      { label: "Public site", detail: "A film-led home, philosophy, listen by category, courses by tier with a lesson player, coaching, contact and legal pages." },
      { label: "Accounts", detail: "Sign-up and sign-in, with branded email sent from the client’s own domain." },
      { label: "Owner CMS", detail: "A member library, drafts with publishing and revision history, audio uploads and a transcript approval flow." },
      { label: "Admin", detail: "Audio, courses, transcripts, members, team, messages, tiers, images, site text, activity and settings." },
    ],
    stack: ["Next.js", "React", "TypeScript", "Supabase", "Cloudflare R2", "Vitest"],
    howNotes: ["Database policies are tested with pgTAP, and a formal security review was done before launch.", "Assistants can edit drafts, but only the owner can publish."],
    proof: [],
    accent: "#8f5e46",
    assets: { cover: "/work/reset-to-sovereignty/cover.webp", coverWidth: 1280, coverHeight: 720, logoLight: "/work/reset-to-sovereignty/logo-light.png", logoDark: "/work/reset-to-sovereignty/logo-dark.png", loop: "/work/reset-to-sovereignty/loop.mp4", shots: { desktop: [{ src: "/work/reset-to-sovereignty/shots/desktop/01.webp", width: 1375, height: 868 }], mobile: [{ src: "/work/reset-to-sovereignty/shots/mobile/01.webp", width: 485, height: 992 }] } },
  },
  {
    id: "createx", slug: "createx", archiveCode: "NS-004", order: 8,
    title: "Createx Pro Concepts", client: "Createx Pro Concepts", sector: "Creative & branding agency",
    period: "May 2026 – Jun 2026", url: "https://www.createxproconcepts.com",
    group: "cms", delivery: "live", tier: "short",
    status: 'published', featured: false,
    oneLiner: "A high-contrast agency portfolio with a project CMS and a hero reel curated from the database.",
    tags: ["Agency portfolio", "Project CMS", "Motion"],
    capabilities: ["cms", "brand-motion"],
    delivered: [
      { label: "Public site", detail: "Home (animated hero, portfolio grid, studio section, featured project, client marquee), Services, project detail pages, and Contact with a budget field." },
      { label: "Admin", detail: "Sign-in and password reset, plus a dashboard, project editor, clients, services, packages and settings." },
      { label: "Hero reel", detail: "Curated from the admin by flagging projects and media as hero content." },
    ],
    stack: ["Next.js", "React", "TypeScript", "Supabase", "Framer Motion", "Tailwind CSS"],
    howNotes: [],
    proof: [{ value: "6", label: "admin sections" }],
    accent: "#d81818",
    assets: { cover: "/work/createx/cover.webp", coverWidth: 1375, coverHeight: 868, logoLight: "/work/createx/logo-light.png", logoDark: "/work/createx/logo-dark.png", shots: { desktop: [{ src: "/work/createx/shots/desktop/01.webp", width: 1375, height: 868 }, { src: "/work/createx/shots/desktop/02.webp", width: 1375, height: 868 }], mobile: [{ src: "/work/createx/shots/mobile/01.webp", width: 485, height: 992 }, { src: "/work/createx/shots/mobile/02.webp", width: 485, height: 992 }] } },
  },
]
