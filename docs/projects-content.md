# Northstack — Project Content Source (for Sprint 6)

Source material for `/work` and the case study pages. Everything here was taken from each client's repository on 18 Dec 2026. **Do not invent facts beyond this file.** If a field isn't here, leave it empty and let the UI hide that block.

- **Archive codes** are chronological by project start.
- **`order`** is the display order. Lower numbers come first.
- **Accent colours** were sampled from each logo and are approximate. Adjust them by eye if needed.
- **Asset paths** are source files on Samuel's PC. Copy them into `public/work/<slug>/` with the target names shown.

---

## NS-001 · BryTwin Homes & Construction
- slug: `brytwin` · order: 6 · tier: standard · group: corporate · status: live
- client: Brytwin Homes & Construction Limited · sector: Real estate & construction · location: Ghana
- period: Oct 2025 – Sep 2026
- url: `https://www.brytwin.consulting` — TODO(samuel): confirm `.consulting` vs `.construction`
- oneLiner: A property and construction website with live listings the client manages from a Google Sheet.
- tags: Property listings · Booking · Technical SEO
- delivered:
  - Public site: Home with featured property, About, Services, Properties, Gallery, Contact
  - Listings: live from the client's Google Sheet; Google Drive photos and video as embeds; slideshow viewer; price currency conversion
  - Lead capture: site-wide consultation booking modal and contact form (honeypot spam filter); Call/WhatsApp chooser
  - Technical SEO: per-page Open Graph, Twitter and canonical tags; JSON-LD; favicon set; sitemap and robots
  - Handover: client README; weekly dependency audit in CI
- stack: Vite, React, TypeScript, React Router, React Hook Form, Zod, Tailwind CSS, Radix UI, Formspree, Vercel
- howNotes:
  - No backend to run: the client edits a spreadsheet and the site updates.
  - Google Drive links are turned into embeddable images and video when the page renders.
- proof: 6 pages · 1 spreadsheet the client controls
- accent: `#e30613` (secondary `#00307a`)
- assets (repo: github.com/samuel1578/Brytwin, clone or download):
  - `public/logo.jpeg` → `logo-light.jpg` (logo on white)
  - `public/og/brytwin-home.png` → `cover.webp`

## NS-002 · PleasureDrome
- slug: `pleasuredrome` · order: 1 · tier: flagship · group: platform · status: live
- client: PleasureDrome™ · sector: Private social club & community · location: Ghana
- period: Mar 2026 – present
- url: `https://www.pdrome.org`
- oneLiner: A tier-gated private members' platform, from application to paid membership, run by curators.
- tags: Membership platform · Payments · Curator CMS
- delivered:
  - Public site: Home, About, Events, Gallery, Marketplace, Contact
  - Onboarding: a 4-step application (personal details, agreements, interests, review) and a waiting room until a curator approves
  - Membership: four tiers (Nexus, Circle, Inner Circle, Curator), each with its own theme, routes and features
  - Member area: real-time chat rooms with reactions; a moderated marketplace; an exclusive content vault; a welfare hub; an inbox; a message-a-curator feature
  - Curator panel: member directory, verification queue, tier navigator, event builder with 6 experience templates, popup and broadcast announcements, activity log, events calendar, marketplace and chat moderation
  - Payments: Paystack monthly and annual memberships with a verified webhook and billing dates
  - Loyalty: Drome Points (an append-only ledger; points for payments, attendance, birthdays, anniversaries and referrals; a rewards catalogue; voucher redemption)
  - Account lifecycle: curator-led deletion with a 30-day recovery window and automated cleanup
  - Email and docs: 8 transactional email types; 3 user manuals (Circle, Inner Circle, Curator)
- stack: Next.js, React, TypeScript, Appwrite, Cloudflare R2, Paystack, Brevo, Vercel Cron, Vitest
- howNotes:
  - Access is enforced per tier and per role, not just hidden in the navigation.
  - Media is served through signed proxy routes, so storage IDs are never exposed.
  - Payments are confirmed by a webhook that verifies HMAC-SHA512 signatures.
  - Delivered across 10+ documented sprints.
- proof: 4 membership tiers · 8 email types · 3 user manuals · 6 event templates
- accent: `#c8344a`
- assets:
  - `C:\Games\v0-pleasure-drome-community-hub\public\pdlogo.jpg` → `logo-light.jpg`
  - `C:\Games\v0-pleasure-drome-community-hub\public\logodark.jpeg` → `logo-dark.jpg`
  - `C:\Games\v0-pleasure-drome-community-hub\public\abouthero.webp` → `cover.webp`

## NS-003 · Global Peace Christian Centre (GPCC)
- slug: `gpcc` · order: 5 · tier: standard · group: cms · status: live
- client: Global Peace Christian Centre · sector: Church · location: Accra, Ghana
- period: Apr 2026 – present
- url: `https://www.gpcconline.org`
- oneLiner: A church website with an admin the team uses to run events, sermons, the gallery, testimonies and pledges.
- tags: Church website · Content admin · SEO
- delivered:
  - Public site: Home; About hub (who we are, beliefs, history, leadership, president's profile, community journey timeline, testimonies); Ministries; Events with detail pages; Media centre (sermons and publications); Gallery with lightbox; Contact
  - Admin: events, sermons, gallery albums and spotlight, testimonies, pledges, newsletter, feedback; validated image uploads
  - SEO programme: a 20-point technical audit, then sitemap, robots and metadata, plus an `llms.txt` that tells GPCC apart from organisations with the same acronym
- stack: Next.js, React, TypeScript, Supabase, Cloudflare, dnd-kit, Zustand, Swiper
- howNotes:
  - Upload checks verify each file's real image type and enforce size limits on the server.
  - The admin can reorder content by drag and drop.
- proof: 7 admin content areas · 20-point SEO audit
- accent: `#b00a0a` (secondary `#90a8d8`)
- assets:
  - `C:\Games\gpcc\public\images\hero\hero121.webp` → `cover.webp`
  - logo: TODO(samuel). `public/images/hero/logo.png` is only 114×105. Supply a larger logo and save it as `logo-light.png`.

## NS-004 · Createx Pro Concepts
- slug: `createx` · order: 8 · tier: short · group: cms · status: live
- client: Createx Pro Concepts · sector: Creative & branding agency
- period: May 2026 – Jun 2026
- url: `https://www.createxproconcepts.com`
- oneLiner: A high-contrast agency portfolio with a project CMS and a hero reel curated from the database.
- tags: Agency portfolio · Project CMS · Motion
- delivered:
  - Public site: Home (animated hero, portfolio grid, studio section, featured project, client marquee), Services, project detail pages, Contact with a budget field
  - Admin with sign-in and password reset: dashboard, project editor, clients, services, packages, settings
  - A hero reel curated from the admin (projects and media flagged as hero content)
- stack: Next.js, React, TypeScript, Supabase, Framer Motion, Tailwind CSS
- proof: 6 admin sections
- accent: `#d81818`
- assets:
  - `C:\Games\createx\public\logo.jpeg` → `logo-light.jpg`
  - `C:\Games\createx\public\logod.jpg` → `logo-dark.jpg`
  - cover: TODO(samuel) — screenshot of the live home page → `cover.webp`

## NS-005 · Deep Rock Mining
- slug: `deep-rock` · order: 4 · tier: standard · group: corporate · status: live
- client: Deep Rock Mining Co. Ltd · sector: Gold trading & mining · location: Accra, Ghana
- period: Aug 2026 – Nov 2026
- url: `https://deeprockminingh.com`
- oneLiner: A premium corporate site for a Ghanaian gold company, with a live gold-price feed.
- tags: Corporate website · Live market data · Brand system
- delivered:
  - Pages: Home, About, Leadership, Mission/Vision/Values, 8 service pages, Sustainability, CSR projects, News, Gallery, Contact, legal pages
  - Live gold market widget: refreshed every 5 minutes and announced accessibly to screen readers
  - WhatsApp partnership CTA; sitemap, robots, web manifest, `llms.txt`
  - A documented design system (copper palette, display and body typefaces, Adinkra patterns) and motion system (viewport reveals, reduced-motion first)
- stack: Next.js, React, TypeScript, Framer Motion, Swiper, Vercel
- howNotes:
  - Market data is cached on the server, so the upstream provider is never called once per visitor.
  - All content lives in typed modules, so copy changes are type-checked.
- proof: 8 service pages · 5-minute live gold price
- accent: `#f0643a` (secondary slate `#2f3a45`)
- assets:
  - `C:\Games\DeepRock\public\deeplogo.png` → `logo-light.png` (transparent, for light backgrounds)
  - `C:\Games\DeepRock\public\images\home\hero\exploration-desktop.jpg` → `cover.webp`

## NS-006 · SL by Hammah
- slug: `hammah` · order: 2 · tier: flagship · group: commerce · status: live
- client: SL by Hammah · sector: Premium African fashion · location: Ghana
- period: Aug 2026 – present
- url: `https://www.hammah.store`
- oneLiner: An editorial fashion storefront where orders start online and continue on WhatsApp, with a members' area for "Hamatees".
- tags: Fashion commerce · WhatsApp ordering · Product CMS
- delivered:
  - Storefront: Home, Shop, Collections (Collection 001: 8 trouser designs), product pages, Our Story, The Hammah Legacy, size guide, delivery, returns, order tracking, legal
  - Accounts: email and Google sign-in, birthday enrolment, profile, saved pieces, order history
  - Ordering: the customer submits delivery details (region, landmark, GhanaPost GPS), the order is stored, and a prefilled WhatsApp conversation continues it
  - Admin: products and variants, collections, categories, homepage curation, CTAs, size guides, media library, orders, notification recipients
  - Email: transactional and birthday emails
- stack: Next.js, React, TypeScript, Supabase, Cloudflare R2, Brevo, Motion, Swiper, Zod
- howNotes:
  - Ordering is request-based on purpose: it fits how the brand already sells, by conversation.
  - Catalogue pages are statically generated and revalidated, so they load fast and update when the admin publishes.
  - Media is stored on R2 and reference-checked, so images in use can't be deleted.
- proof: 64 pre-rendered pages · 8 launch designs
- accent: `#3f5a8f`
- assets:
  - `C:\Games\Hammat\public\images\hammah\global\logo\logo-primary-dark.png` → `logo-dark.png` (white wordmark)
  - `C:\Games\Hammat\public\images\hammah\global\logo\logo-primary-light.png` → `logo-light.png` (black wordmark)
  - `C:\Games\Hammat\public\images\hammah\shop\hero\shop-hero.png` → `cover.webp`
  - `C:\Games\Hammat\public\images\hammah\collections\collection-001\colhero-desktop.png` → `shots/collection.webp`

## NS-007 · 2ND WAVE Laundry
- slug: `2nd-wave` · order: 3 · tier: flagship · group: cms · status: live
- client: 2nd Wave Laundry Services · sector: Laundry & garment care · location: Ashaiman & Katamanso, Ghana
- period: Oct 2026 – Nov 2026
- url: `https://www.2ndwavelaundry.com`
- oneLiner: A laundry brand website with online pickup booking and the operations admin behind it.
- tags: Pickup booking · Operations admin · Email system
- delivered:
  - Public site: Home, 11 services, How it works, 3 branch pages, About, Contact, Gallery, FAQs, Blog, Reviews
  - Booking: a 4-step pickup request with photo upload; quote and commercial enquiry forms; reviews; newsletter interest
  - Admin for invited staff with 2 roles: bookings (status flow, notes, photos, cancellation), enquiries, review moderation, website content (services, locations, gallery, blog, FAQs, promotions) with draft, publish and archive, media library, staff, alert recipients
  - Email system: an outbox with a background worker, retry, resend and a delivery log; branded templates for each event
  - System, light and dark themes; accessibility (focus management, skip link, reduced motion)
- stack: Next.js, React, TypeScript, Supabase, Brevo, Motion
- howNotes:
  - Database row-level security means staff can only read their own profile, and roles are never trusted from the browser.
  - Email goes through an outbox, so a provider outage delays messages but never loses them.
  - Database migrations are tested in CI against an embedded Postgres (PGlite).
- proof: 496 automated tests · 11 services · 3 branches
- accent: `#0a7bc4` (secondary `#001848`)
- assets:
  - `C:\Games\2ND WAVE\public\images\logo.png` → `logo-light.png` (transparent)
  - `C:\Games\2ND WAVE\public\images\hero1.jpg` → `cover.webp`
  - `C:\Games\2ND WAVE\public\logo-animated.mp4` → `loop.mp4` (optional hover loop)

## NS-008 · Reset to Sovereignty
- slug: `reset-to-sovereignty` · order: 7 · tier: standard · group: platform · status: in-build
- client: Reset to Sovereignty · sector: Wellness & coaching
- period: Nov 2026 – present
- url: `https://www.resettosovereignty.com` (pre-launch; don't show a "Visit site" button while the status is in-build)
- oneLiner: An audio-first wellness platform with free listening, tiered courses and coaching, all editable by the owner.
- tags: Audio platform · Courses · Owner CMS
- delivered (so far):
  - Public site: film-led home, philosophy, listen by category, courses by tier with a lesson player, coaching, contact, legal pages
  - Accounts: sign-up and sign-in with branded email sent from the client's own domain
  - Member library; owner CMS with drafts, publishing and revision history; audio uploads; transcript approval flow
  - Admin: audio, courses, transcripts, members, team, messages, tiers, images, site text, activity, settings
- stack: Next.js, React, TypeScript, Supabase, Cloudflare R2, Vitest
- howNotes:
  - Database policies are tested with pgTAP, and a formal security review was done before launch.
  - Assistants can edit drafts, but only the owner can publish.
- proof: — (add at launch)
- accent: `#8f5e46` (secondary sage `#4f7a35`)
- assets:
  - `C:\Games\SOVERIGNTY\public\brand\rts-logo-dark.png` → `logo-dark.png`
  - `C:\Games\SOVERIGNTY\public\brand\rts-logo-light.png` → `logo-light.png`
  - `C:\Games\SOVERIGNTY\public\media\hero-poster.jpg` → `cover.webp`
  - `C:\Games\SOVERIGNTY\public\media\hero-preview.mp4` → `loop.mp4` (optional)
