'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowUpRight, Menu, Monitor, Moon, Sun, X } from 'lucide-react'
import { cx, navItems } from '@/lib/data'
import { getContactLinks, site } from '@/lib/site'
import { LIGHT_QUERY, THEME_STORAGE_KEY, type ResolvedTheme, type ThemePref } from '@/lib/theme'
import { sectionLabel } from './section-label'
import { NorthStackMark } from '@/components/brand/northstack-mark'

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

function MobileMenu({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeButton.current?.focus()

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
      onKeyDown={trapFocus}
    >
      <div className="mobile-menu-top">
        <span className="mono mobile-menu-brand">
          <NorthStackMark size={22} /> / Navigation
        </span>
        <button ref={closeButton} type="button" onClick={onClose} aria-label="Close navigation">
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="Primary">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(pathname, item.href) ? 'page' : undefined}
            onClick={onClose}
          >
            <span>{item.number}</span>
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="mobile-menu-footer">
        <ThemeToggle />
        <span className="mono">Digital systems archive</span>
      </div>
    </div>
  )
}

export function ArchiveNav() {
  const pathname = usePathname()
  // The menu belongs to the route it was opened on, so any navigation (links, back button) closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const trigger = useRef<HTMLButtonElement>(null)

  const close = useCallback(() => {
    setOpenOn(null)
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
          onClick={() => setOpenOn(pathname)}
          aria-label="Open navigation"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? 'mobile-menu' : undefined}
        >
          <Menu size={18} aria-hidden="true" />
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
      {open && <MobileMenu pathname={pathname} onClose={close} />}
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
