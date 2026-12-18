'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type TransitionEvent,
} from 'react'
import { ArrowUpRight, Monitor, Moon, Sun, X } from 'lucide-react'
import { cx, navItems } from '@/lib/data'
import { availabilityShort, getContactLinks, site, siteClock } from '@/lib/site'
import { LIGHT_QUERY, THEME_STORAGE_KEY, type ResolvedTheme, type ThemePref } from '@/lib/theme'
import { sectionLabel } from './section-label'
import { NorthStackMark } from '@/components/brand/northstack-mark'
import { ParticleMark } from '@/components/brand/particle-mark'

/* ---------- Theme ---------- */

const THEME_EVENT = 'northstack-themechange'

const themeOptions: { value: ThemePref; label: string; icon: ReactNode }[] = [
  { value: 'dark', label: 'Dark theme', icon: <Moon size={13} aria-hidden="true" /> },
  { value: 'light', label: 'Light theme', icon: <Sun size={13} aria-hidden="true" /> },
  { value: 'system', label: 'System theme', icon: <Monitor size={13} aria-hidden="true" /> },
]

function readThemePref(): ThemePref {
  const pref = document.documentElement.dataset.themePref
  return pref === 'light' || pref === 'system' ? pref : 'dark'
}

function subscribeToThemePref(onChange: () => void) {
  window.addEventListener(THEME_EVENT, onChange)
  return () => window.removeEventListener(THEME_EVENT, onChange)
}

function resolveTheme(pref: ThemePref): ResolvedTheme {
  if (pref !== 'system') return pref
  return window.matchMedia(LIGHT_QUERY).matches ? 'light' : 'dark'
}

function applyThemePref(pref: ThemePref) {
  const root = document.documentElement
  root.dataset.themePref = pref
  root.dataset.theme = resolveTheme(pref)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, pref)
  } catch {
    // Storage unavailable (private mode, blocked): the choice still applies for this page view.
  }
  window.dispatchEvent(new Event(THEME_EVENT))
}

export function ThemeToggle() {
  // The server snapshot is null; the real pref is read from the DOM (set by the head script) after hydration.
  const pref = useSyncExternalStore(subscribeToThemePref, readThemePref, () => null)
  const buttons = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    if (pref !== 'system') return
    const query = window.matchMedia(LIGHT_QUERY)
    const sync = () => {
      document.documentElement.dataset.theme = query.matches ? 'light' : 'dark'
    }
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [pref])

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const current = Math.max(0, themeOptions.findIndex((option) => option.value === pref))
    const next = (current + step + themeOptions.length) % themeOptions.length
    applyThemePref(themeOptions[next].value)
    buttons.current[next]?.focus()
  }

  const checkedIndex = themeOptions.findIndex((option) => option.value === pref)

  return (
    <div className="theme-toggle" role="radiogroup" aria-label="Colour theme" onKeyDown={onKeyDown}>
      {themeOptions.map((option, index) => {
        const checked = option.value === pref
        const focusable = checked || (checkedIndex === -1 && index === 0)
        return (
          <button
            key={option.value}
            ref={(element) => {
              buttons.current[index] = element
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option.label}
            tabIndex={focusable ? 0 : -1}
            onClick={() => applyThemePref(option.value)}
          >
            {option.icon}
          </button>
        )
      })}
    </div>
  )
}

/* ---------- Navigation ---------- */

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== '/' && pathname.startsWith(`${href}/`))
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

/* Menu timings (ms). The CSS uses the same values; these drive the exit fallback. */
/** Links leave together before the panel closes. */
const LINK_EXIT_MS = 250
/** A tapped link holds its nudge this long before the exit starts. */
const TAP_HOLD_MS = 200
/** If the panel's clip-path transitionend never arrives, unmount this long after the panel starts closing. */
const EXIT_FALLBACK_MS = 600
const CLOCK_EVERY_MS = 15_000

type MenuState = {
  /** The route the menu was opened on. Navigating away from it starts the exit. */
  openOn: string
  closing: boolean
  /** The tapped link, if the exit was started by one. */
  tapped: string | null
  /** Centre of the trigger in viewport px: the clip-path circle grows from and shrinks back into it. */
  x: number
  y: number
}

function useSiteClock() {
  const [clock, setClock] = useState(() => siteClock())
  useEffect(() => {
    const id = window.setInterval(() => setClock(siteClock()), CLOCK_EVERY_MS)
    return () => window.clearInterval(id)
  }, [])
  return clock
}

function MobileMenu({
  menu,
  closing,
  onClose,
  onTap,
  onExited,
}: {
  menu: MenuState
  closing: boolean
  onClose: () => void
  onTap: (href: string) => void
  onExited: () => void
}) {
  const dialog = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const clock = useSiteClock()
  const exitDelay = menu.tapped ? TAP_HOLD_MS : 0

  // Mounted for the menu's whole life, including the exit: scroll lock, Escape, and closing on wide viewports.
  useEffect(() => {
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    // The dialog is hidden by CSS on wide viewports, so close it rather than leave the page locked.
    const desktop = window.matchMedia('(min-width: 801px)')
    const onResize = () => {
      if (desktop.matches) onClose()
    }

    document.addEventListener('keydown', onKey)
    desktop.addEventListener('change', onResize)
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener('keydown', onKey)
      desktop.removeEventListener('change', onResize)
    }
  }, [onClose])

  // Focus the close button on open, and again if the menu is reopened mid-exit.
  useEffect(() => {
    if (!closing) closeButton.current?.focus()
  }, [closing])

  // Exit: unmount on the panel's clip-path transitionend (below), or after the fallback. No animation, no wait.
  useEffect(() => {
    if (!closing) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const id = window.setTimeout(onExited, reduced ? 0 : exitDelay + LINK_EXIT_MS + EXIT_FALLBACK_MS)
    return () => window.clearTimeout(id)
  }, [closing, exitDelay, onExited])

  function onTransitionEnd(event: TransitionEvent<HTMLDivElement>) {
    if (closing && event.target === event.currentTarget && event.propertyName === 'clip-path') onExited()
  }

  // Focus stays trapped through the exit: the dialog is still mounted and still handles Tab.
  function trapFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Tab' || !dialog.current) return
    const items = Array.from(dialog.current.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div
      ref={dialog}
      id="mobile-menu"
      className="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      data-state={closing ? 'closing' : 'open'}
      data-tapped={menu.tapped ? '' : undefined}
      style={{ '--menu-x': `${menu.x}px`, '--menu-y': `${menu.y}px` } as CSSProperties}
      onKeyDown={trapFocus}
      onTransitionEnd={onTransitionEnd}
    >
      {/* Decorative and mounted with the menu, so the assembly plays on every open and the loop dies with it. */}
      <div className="mobile-menu-mark" aria-hidden="true">
        <ParticleMark density={0.8} trackWindow />
      </div>
      <div className="mobile-menu-top">
        <span className="mono mobile-menu-brand">
          <NorthStackMark size={22} /> / Navigation
        </span>
        <button ref={closeButton} type="button" onClick={onClose} aria-label="Close navigation">
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="Primary">
        {navItems.map((item, index) => {
          const current = isActive(menu.openOn, item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cx('menu-link', menu.tapped === item.href && 'is-tapped')}
              style={{ '--i': index } as CSSProperties}
              aria-current={current ? 'page' : undefined}
              onClick={() => onTap(item.href)}
            >
              <span className="menu-link-num">{item.number}</span>
              <span className="menu-link-mask">
                <span className="menu-link-text">
                  {item.label}
                  <span className="menu-link-arrow" aria-hidden="true">
                    ↗
                  </span>
                  {current && <span className="menu-link-line" aria-hidden="true" />}
                </span>
              </span>
            </Link>
          )
        })}
      </nav>
      <div className="mobile-menu-footer">
        <ThemeToggle />
        <span className="mono menu-status">
          <span>{clock}</span>
          <span className="menu-status-dot" aria-hidden="true" />
          <span>{availabilityShort}</span>
        </span>
      </div>
    </div>
  )
}

export function ArchiveNav() {
  const pathname = usePathname()
  const [menu, setMenu] = useState<MenuState | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  // Any navigation away from the route it was opened on (links, back button) runs the same exit.
  const closing = menu !== null && (menu.closing || menu.openOn !== pathname)
  const expanded = menu !== null && !closing

  function openMenu() {
    const rect = trigger.current?.getBoundingClientRect()
    setMenu({
      openOn: pathname,
      closing: false,
      tapped: null,
      x: rect ? rect.left + rect.width / 2 : window.innerWidth - 40,
      y: rect ? rect.top + rect.height / 2 : 32,
    })
  }

  const close = useCallback(() => setMenu((m) => (m && !m.closing ? { ...m, closing: true } : m)), [])
  // Navigation is not delayed: the link's default click runs, and the route change finds the menu already closing.
  const tap = useCallback((href: string) => setMenu((m) => (m && !m.closing ? { ...m, closing: true, tapped: href } : m)), [])
  const exited = useCallback(() => {
    setMenu(null)
    trigger.current?.focus()
  }, [])

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="site-header">
        <Link href="/" className="brand-mark" aria-label="NorthStack Collective home">
          <NorthStackMark size={26} />
          <span>
            NorthStack
            <br />
            Collective
          </span>
        </Link>
        <div className="header-meta">
          Digital systems archive <span>—</span> 2026
        </div>
        <button
          ref={trigger}
          type="button"
          className="menu-trigger"
          onClick={openMenu}
          aria-label={expanded ? 'Close navigation' : 'Open navigation'}
          aria-haspopup="dialog"
          aria-expanded={expanded}
          aria-controls={menu ? 'mobile-menu' : undefined}
        >
          <span className="menu-trigger-icon" aria-hidden="true">
            <span />
            <span />
          </span>
          <span>Menu</span>
        </button>
      </header>
      <aside className="desktop-rail">
        <div className="rail-label">Index / Navigate</div>
        <nav aria-label="Primary">
          {navItems.map((item) => {
            const active = isActive(pathname, item.href)
            return (
              <Link key={item.href} href={item.href} className={cx(active && 'current')} aria-current={active ? 'page' : undefined}>
                <span>{item.number}</span>
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="rail-bottom">
          <ThemeToggle />
          <NorthStackMark size={18} className="rail-mark" />
          <span>© NorthStack / {site.city}</span>
        </div>
      </aside>
      {menu && <MobileMenu menu={menu} closing={closing} onClose={close} onTap={tap} onExited={exited} />}
    </>
  )
}

/* ---------- Footer & frame ---------- */

export function ArchiveFooter() {
  const links = getContactLinks()
  return (
    <footer className="site-footer">
      <div>
        <span className="mono footer-brand">
          <NorthStackMark size={20} /> NS / 2026
        </span>
        <p>NorthStack Collective is an independent practice working between product design, engineering, and systems thinking.</p>
      </div>
      {links.length > 0 && (
        <div className="footer-links">
          {links.map((link) => (
            <a
              key={link.key}
              href={link.href}
              {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {link.label} <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </footer>
  )
}

export function PageFrame({
  children,
  eyebrow,
  title,
  aside,
}: {
  children: ReactNode
  eyebrow?: string
  title?: string
  /** Optional artwork beside the heading (/work). Pages without it render exactly as before. */
  aside?: ReactNode
}) {
  return (
    <>
      <ArchiveNav />
      <main id="main" tabIndex={-1} className="page-frame">
        {aside ? (
          <div className="page-heading has-aside">
            <div className="page-heading-text">
              <span className="mono">{eyebrow ? sectionLabel(eyebrow) : null}</span>
              <h1>{title}</h1>
            </div>
            <div className="page-heading-aside">{aside}</div>
          </div>
        ) : (
          (eyebrow || title) && (
            <div className="page-heading">
              <span className="mono">{eyebrow ? sectionLabel(eyebrow) : null}</span>
              <h1>{title}</h1>
            </div>
          )
        )}
        {children}
      </main>
      <ArchiveFooter />
    </>
  )
}
