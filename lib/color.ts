import type { CSSProperties } from 'react'

/** Theme backgrounds. Keep in sync with `--bg` in app/globals.css. */
const THEME_BG = { dark: '#11110f', light: '#ece8dc' } as const

type Rgb = [number, number, number]

const toRgb = (hex: string): Rgb => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb
}

const toHex = (rgb: Rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`

const luminance = ([r, g, b]: Rgb) => {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(toRgb(a)), luminance(toRgb(b))].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/**
 * The accent, mixed towards white (on dark) or black (on light) just far enough to reach `minRatio`
 * against the background. The hue is kept; an accent that already passes is returned unchanged.
 */
export function readableAccent(accent: string, background: string, minRatio = 4.5): string {
  const base = toRgb(accent)
  const target: Rgb = luminance(toRgb(background)) < 0.5 ? [255, 255, 255] : [0, 0, 0]
  for (let step = 0; step <= 50; step++) {
    const t = step / 50
    const mixed = toHex(base.map((c, i) => c + (target[i] - c) * t) as Rgb)
    if (contrastRatio(mixed, background) >= minRatio) return mixed
  }
  return toHex(target)
}

/**
 * CSS variables for a project's accent:
 * - `--project-accent`: the raw brand colour, for decoration only (dots, rules, fallback panels).
 * - `--project-accent-text-dark` / `-light`: ≥ 4.5:1 on each theme's background, for text. The stylesheet
 *   picks one into `--project-accent-text` based on `data-theme`.
 */
export function accentVars(accent: string): CSSProperties {
  return {
    '--project-accent': accent,
    '--project-accent-text-dark': readableAccent(accent, THEME_BG.dark),
    '--project-accent-text-light': readableAccent(accent, THEME_BG.light),
  } as CSSProperties
}
