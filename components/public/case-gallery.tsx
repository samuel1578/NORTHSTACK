'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { Shot } from '@/lib/projects'

type Device = 'desktop' | 'mobile'
type Props = { title: string; shots: { desktop: Shot[]; mobile: Shot[] } }

const shotAlt = (title: string, device: Device, index: number, total: number) =>
  `${title}, ${device} screenshot ${index + 1} of ${total}`

/**
 * UI screenshots of the delivered site, matched to the visitor's device. Both sets are rendered and CSS shows one
 * per breakpoint (max-width: 800px), so there is no hydration mismatch or flash. The hidden set is display:none:
 * it leaves the accessibility tree and its lazy images are not fetched. If one set is empty the other is shown at
 * both breakpoints; if both are empty nothing renders.
 */
export function CaseGallery({ title, shots }: Props) {
  const { desktop, mobile } = shots
  if (desktop.length === 0 && mobile.length === 0) return null
  if (mobile.length === 0) return <GallerySet title={title} device="desktop" shots={desktop} />
  if (desktop.length === 0) return <GallerySet title={title} device="mobile" shots={mobile} />
  return (
    <>
      <GallerySet title={title} device="desktop" shots={desktop} only="desktop" />
      <GallerySet title={title} device="mobile" shots={mobile} only="mobile" />
    </>
  )
}

type SetProps = { title: string; device: Device; shots: Shot[]; only?: Device }

/**
 * Thumbnail grid with its own lightbox. Uses the native <dialog> (modal: focus is contained, the page behind is
 * inert, Esc closes). Arrow keys step through this set only. Focus returns to the thumbnail that opened it.
 */
function GallerySet({ title, device, shots, only }: SetProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const thumbs = useRef<Array<HTMLButtonElement | null>>([])
  const [open, setOpen] = useState<number | null>(null)
  const total = shots.length

  const show = (index: number) => {
    setOpen(index)
    dialog.current?.showModal()
  }

  const step = useCallback((delta: number) => {
    setOpen((current) => (current === null ? current : (current + delta + total) % total))
  }, [total])

  // Fires for Esc, the close button and backdrop clicks alike.
  function onClose() {
    const opener = open
    setOpen(null)
    if (opener !== null) thumbs.current[opener]?.focus()
  }

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      step(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      step(-1)
    }
  }

  // Lock page scroll while the lightbox is open.
  useEffect(() => {
    if (open === null) return
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [open])

  const current = open === null ? null : shots[open]

  return (
    <div className="case-gallery-set" data-device={device} data-only={only}>
      <ul className="case-gallery">
        {shots.map((shot, index) => (
          <li key={shot.src}>
            <button
              type="button"
              className="case-gallery-thumb"
              style={{ aspectRatio: `${shot.width} / ${shot.height}` } satisfies CSSProperties}
              ref={(element) => {
                thumbs.current[index] = element
              }}
              onClick={() => show(index)}
              aria-label={`Open ${shotAlt(title, device, index, total)}`}
            >
              <img
                src={shot.src}
                alt={shotAlt(title, device, index, total)}
                width={shot.width}
                height={shot.height}
                loading="lazy"
                decoding="async"
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        className="lightbox"
        data-device={device}
        aria-label={`${title} ${device} gallery`}
        onClose={onClose}
        onKeyDown={onKeyDown}
        onClick={(event) => {
          // A click on the backdrop lands on the <dialog> itself.
          if (event.target === event.currentTarget) dialog.current?.close()
        }}
      >
        {current && open !== null && (
          <figure className="lightbox-figure">
            <img
              src={current.src}
              alt={shotAlt(title, device, open, total)}
              width={current.width}
              height={current.height}
              decoding="async"
            />
            <figcaption className="mono">
              {String(open + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </figcaption>
          </figure>
        )}
        <div className="lightbox-controls mono">
          {total > 1 && (
            <>
              <button type="button" onClick={() => step(-1)} aria-label="Previous image">
                ← Prev
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next image">
                Next →
              </button>
            </>
          )}
          <button type="button" onClick={() => dialog.current?.close()}>
            Close ✕
          </button>
        </div>
      </dialog>
    </div>
  )
}
