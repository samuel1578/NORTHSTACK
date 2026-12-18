# Northstack Collective — Portfolio Sprint Plan

Base: `C:\Games\NORTHSTACK` (v0 export, Next.js 16 / React 19 / TS / Tailwind v4 + hand-written `app/globals.css`, pnpm). Executor: Claude Code. Samuel tests manually.

## Decisions locked
- Northstack is a **studio** → "we" voice everywhere.
- Approved signature features: live system map, cursor-follow project preview, ⌘K archive search, case-study view transitions, live status strip.
- Samuel's idea: **mobile vertical project carousel**, active project's info shown beside it.
- Domain not bought yet → `NEXT_PUBLIC_SITE_URL` env with localhost fallback.
- Public site ships from typed content first; Supabase CMS comes later.

## Sprints
| # | Sprint | Scope | Depends on |
|---|---|---|---|
| S1 | Stabilise | Build hygiene, theme (system + no flash), next/font, draft leak, admin ID lookup, site config, SEO basics, a11y, code cleanup | — |
| S2 | Project index | Mobile vertical reel, desktop cursor preview, working filters | S1 |
| S3 | Status + ⌘K | Live status strip (Accra time, availability, now building), command palette over projects/tech/pages | S1 |
| S4 | System map | Interactive projects ↔ technologies ↔ capabilities graph derived from data, click-to-filter | S2 |
| S5 | Transitions + motion | View Transitions row → case study hero, reveal system, reduced-motion paths | S2 |
| S6 | Content | Real projects, screenshots, per-project case study copy (Samuel supplies) | parallel |
| Later | Conversion + CMS | Brief builder (Supabase + Brevo), WhatsApp CTA, packages; Supabase admin + auth via proxy.ts + RLS | S1–S5 |

## Content gap (S6)
Public GitHub (samuel1578) only shows LibraryMS, NewVintageLuxuryCandles, CLIENT-KIM-WEBSITE plus forks; client work is private. Per project Samuel must supply: name, client permission, year, category, roles, stack, live URL, 3–6 screenshots, problem, what we built, outcome/metrics, client quote.

---

## S1 prompt

```markdown
# Sprint 1 — Stabilise the Northstack foundation (code task)

## Context
- Repo: Northstack Collective portfolio. Next.js 16 App Router (route `params` are Promises), React 19, TypeScript strict, pnpm.
- Styling is a hand-written `app/globals.css` (CSS variables + plain classes). Tailwind v4 is imported but barely used. Do not convert to Tailwind and do not redesign anything.
- Data is hardcoded in `lib/data.ts`. `app/admin/*` is a UI mock with no backend or auth.
- Northstack is a studio: use "we" in all copy.

## Tasks
1. **Build hygiene**
   - Remove `typescript.ignoreBuildErrors` from `next.config.mjs` and fix anything it was hiding.
   - Rename the package to `northstack`.
2. **Theme**
   - Today, "system" matches no CSS rule, and the theme flashes on load because storage is only read in `useEffect`.
   - Add an inline script in `<head>` that runs before paint. It reads `localStorage['northstack-theme']`, sets `data-theme` to the resolved value (`dark` or `light`) and sets `data-theme-pref` to the user's choice (`dark`, `light` or `system`). Wrap storage access in try/catch.
   - Add `suppressHydrationWarning` on `<html>`.
   - The toggle reads the pref from the DOM after mount, listens to `prefers-color-scheme` while the pref is `system`, and is a `role="radiogroup"` with `aria-checked` buttons.
   - CSS keys only on the resolved `data-theme`.
3. **Fonts**: replace the Google Fonts `@import` in `globals.css` with `next/font/google` (Space_Grotesk 400–700, DM_Mono 400/500) exposed as `--font-sans` and `--font-mono`, and point the existing `--serif` and `--mono` variables at them.
4. **Data access**
   - In `lib/data.ts` add `getPublishedProjects`, `getFeaturedProjects(limit)`, `getPublishedProject(slug)`, `getNextPublishedProject(slug)` (returns undefined when fewer than 2 are published) and `getProjectById(id)`. Remove the old `getProject` and `getNextProject`.
   - Public pages may only use the published helpers. Drafts and archived records must never render or appear in lists.
   - `app/work/[slug]`: add `generateStaticParams` over published projects, `dynamicParams = false`, and `generateMetadata` (title, description from summary). Hide the "next record" block when there is no next record.
   - Admin editor `app/admin/projects/[id]`: use `getProjectById`. An unknown id calls `notFound()`. Remove the silent fallback to PleasureDrome.
5. **Site config**
   - Create `lib/site.ts`, typed, with: name, description, `url` (from `NEXT_PUBLIC_SITE_URL`, falling back to `http://localhost:3000`), city `Accra`, timeZone `Africa/Accra`, `availability { open, label }`, `currentlyBuilding: string | null`, and `contact { email, whatsapp, github, linkedin }`.
   - Set github to `https://github.com/samuel1578` and the other contact fields to `null`.
   - Add a `getContactLinks()` helper that skips null values (WhatsApp href is `https://wa.me/<digits>`).
   - Replace every hardcoded `hello@northstack.co`, `github.com/northstack`, `linkedin.com/in/northstack` and `href="#"` across the public pages and the admin settings defaults with values from this config. Null contacts are hidden, never rendered as dead links.
6. **Copy voice**: change Profile from "I work between…" to "we".
7. **SEO**
   - Root metadata with `metadataBase`, a title template `%s — Northstack Collective`, OpenGraph basics and `locale en_GH`.
   - Per-page metadata for work, profile, lab and contact.
   - Add `app/sitemap.ts` (static pages plus published projects only) and `app/robots.ts` (disallow `/admin`).
   - Add `app/admin/layout.tsx` with `robots: { index: false, follow: false }`.
8. **Accessibility**
   - Skip link to `#main`, and give every public page's `<main>` the id `main`.
   - `aria-current="page"` on the active rail link.
   - Mobile menu becomes `role="dialog" aria-modal="true"`: Escape closes it, focus is trapped, body scroll is locked, and focus returns to the trigger on close.
   - Global `:focus-visible` outline using `--accent`.
   - Raise the 8–9px mono text to at least 10px.
   - Check `--muted` against `--bg` in both themes and adjust the values so small text meets 4.5:1.
9. **Code cleanup (no visual change)**
   - Reformat the one-line JSX files into readable, typed components.
   - Move inline styles into classes in `globals.css`: not-found, admin login, lab, the case-study `translateY` art, and the admin shell's repeated mono labels.
   - Fix the broken style object on the admin media page (`{...{background:''},...({} as object)}`).
10. **Dependencies**
    - Grep first. If `components/ui/button.tsx` is unused, delete it along with `components.json`, and remove `@base-ui/react`, `shadcn` and `class-variance-authority` if nothing else uses them.
    - Mount `<Analytics />` from `@vercel/analytics/next` in the root layout.
    - Update `pnpm-lock.yaml` with pnpm.

## Out of scope
Auth, Supabase, new features, layout or visual redesign, new dependencies.

## Acceptance
- `pnpm exec tsc --noEmit` and `pnpm build` pass without `ignoreBuildErrors`.
- The build output does not generate `/work/experimental-system` (draft).
- `grep -r "hello@northstack\|href=\"#\"" app components` returns nothing.
- `/admin/projects/2` renders Hammah, and `/admin/projects/999` returns a 404.
- Do not take screenshots or run browser tests; I test manually.

## Report back
Files changed, decisions made (including contrast values changed), and anything skipped and why.
```

## S2 prompt

```markdown
# Sprint 2 — Project index: mobile vertical reel, desktop cursor preview, working filters (code task)

## Context
Sprint 1 is done: published-only data helpers, `lib/site.ts`, `next/font`, theme script, and the a11y pass are in place. Keep the existing "Digital Archive" look (`globals.css` variables, mono metadata, uppercase display type). No new dependencies.

## 1. Data
- Add `group: 'product' | 'commerce' | 'systems' | 'experiments'` to `Project`, plus an exported `projectGroups` list of `{ value, label }`.
- Set the groups: pleasuredrome → product, hammah → commerce, brytwin-homes → product, experimental-system → experiments.
- Add an optional `liveUrl?: string`.
- `projectArt(cover)`: if `cover` starts with `/`, return a `background` of `center / cover no-repeat url(...)`. Otherwise use the existing gradient map. This lets real screenshots replace the gradients later without touching components.

## 2. `components/public/project-index.tsx` (client)
Export `ProjectIndex({ projects, headingLevel })`. It renders a desktop view and a mobile view from the same list; CSS shows one per breakpoint (800px), so only one is in the accessibility tree. With zero projects it shows the empty state "No records in this section yet."

### Desktop rows + cursor preview
- Keep the existing `.project-row` grid (code / title / category / year).
- On devices matching `(hover: hover) and (pointer: fine)`, one fixed `.cursor-preview` element (about 340×240, `pointer-events: none`, `aria-hidden`) trails the pointer at about +170px x.
- Position comes from a requestAnimationFrame lerp (ease 0.18) that stops once settled. With `prefers-reduced-motion` it snaps (ease 1). On first entry it jumps to the pointer instead of flying in.
- It holds one art layer per project, stacked, and cross-fades to the hovered one (opacity only), with a mono label "NS-00X / Open record".
- Non-hovered rows dim to about 35% opacity while one is hovered.
- Only `transform` and `opacity` animate.

### Mobile vertical reel (≤800px)
This is Samuel's idea: a vertical carousel where the active cover's record details sit beside it.

**Pattern.** It must be scroll-driven by the page. Do not use a nested scroll container (nested scrollers trap the thumb).
- Outer `.reel` height is `calc(var(--reel-count) * 70svh + 30svh)`.
- Inside it, `.reel-stage` is `position: sticky`, `top: 64px` (the mobile header height), `height: calc(100svh - 64px)`.
- The stage is a 2-column grid of about 56% / 44% with a 14px gap.
  - Left, `.reel-track`: overflow hidden, mask-faded at top and bottom. A `.reel-rail` stacks cards (aspect about 3/4, width 100%).
  - The rail is translated by `calc(var(--reel-pos) * -1 * (card height + gap))` and vertically offset so the active card sits centred.
  - Inactive cards are `scale(.86)` and `opacity(.4)`; the active card is 1/1. CSS transition 300ms. With reduced motion there's no transition, but the scroll-linked translate stays because the user's own scroll drives it.
- Right, `.reel-info` (`aria-live="polite"`):
  - Counter `01 — progress bar — 03`, with the bar width driven by `--reel-progress`.
  - The active record: archive code in accent, title (clamp about 1.5–2rem, uppercase, `overflow-wrap: anywhere`), tagline, a `dl` of Type / Year / Stack, and a CTA "Open record ↗" linking to `/work/[slug]`.
  - The record block is keyed by project id so it can run a short fade-up on change (none under reduced motion).

**JS.**
- On scroll and resize, throttled with requestAnimationFrame:
  - progress = clamp(−sectionRect.top / (section height − stage height), 0, 1)
  - position = progress × (count − 1)
- Write `--reel-pos` and `--reel-progress` with `style.setProperty`. Call `setState` only when `Math.round(position)` changes (never on every frame).
- Clean up listeners and any pending frame.

**Keyboard.**
- All cards are focusable links with an aria-label of `title, category, year`.
- On focus, scroll the window so that card becomes active: `window.scrollTo` to sectionTop + (index / (count − 1)) × travel, using `behavior: 'auto'` under reduced motion.

**Edge cases.**
- One project: no reel. Render a static card + info layout.
- It must work at 360px width.
- The header offset must match the mobile header height variable. Add `--header-h` to `:root` and use it in both places.

## 3. Pages
- **Home (`app/page.tsx`)**: section "02 / Selected work" uses `ProjectIndex` with `getFeaturedProjects(3)`. Remove the standalone large gradient above the list, since the preview and reel replace it.
- **Work (`app/work/page.tsx`)**: the server page passes `getPublishedProjects()` to a client `WorkArchive`. `WorkArchive` has working filter buttons ("All / NN", then one per group that has at least one published project, with counts), uses `aria-pressed`, and syncs to `?type=` using `useSearchParams` + `router.replace` (wrap it in `<Suspense>`). An invalid `type` falls back to All. The list below is `ProjectIndex` with `headingLevel="h3"`.
- Delete the old `.index-table` markup and CSS once nothing uses it.

## Out of scope
System map, ⌘K, view transitions, status strip, content changes.

## Acceptance
- `pnpm exec tsc --noEmit` and `pnpm build` pass.
- No layout shift from the preview element; it sits outside the document flow.
- There are no per-frame React re-renders in the reel (state changes only when the active index changes).
- Do not take screenshots or run browser tests; I test manually.

## Report back
Files changed, the final reel and preview numbers you chose, and anything you deviated from and why.
```

## S3–S5 outlines (prompts to be written after S2 lands)
- **S3**
  - Status strip in the header: Accra time via `Intl` with `Africa/Accra`, ticking every 15s, rendered after mount to avoid hydration mismatch; availability dot; `currentlyBuilding` if set.
  - ⌘K / Ctrl+K palette (and a header button on mobile), with no dependency: an accessible combobox/listbox, fuzzy match over published projects, technologies, capabilities and pages, arrow-key navigation, Enter to go, Escape to close, focus trap.
- **S4**
  - System map: nodes and edges built from the project data (project→technology, project→capability), rendered as SVG with a hand-tuned layout (no physics lib).
  - Hover or focus highlights connected nodes; clicking a technology filters `/work?tech=`. A list fallback on mobile and for screen readers.
- **S5**
  - View Transitions: React `<ViewTransition>` / `experimental.viewTransition` if stable in the installed Next version, otherwise the native API, plus a shared `view-transition-name` from the row cover to the case-study hero.
  - IntersectionObserver reveal utility, and a full reduced-motion audit.
