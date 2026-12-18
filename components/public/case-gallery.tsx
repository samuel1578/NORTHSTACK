'use client'

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'

type Props = { title: string; shots: string[] }

const shotAlt = (title: string, index: number, total: number) => `${title}, screenshot ${index + 1} of ${total}`

/**
 * Thumbnail grid with a lightbox. Uses the native <dialog> (modal: focus is contained, the page behind is inert,
 * Esc closes). Arrow keys step through the shots. Focus returns to the thumbnail that opened it.
 */
export function CaseGallery({ title, shots }: Props) {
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

  return (
    <>
      <ul className="case-gallery">
        {shots.map((shot, index) => (
          <li key={shot}>
            <button
              type="button"
              className="case-gallery-thumb"
              ref={(element) => {
                thumbs.current[index] = element
              }}
              onClick={() => show(index)}
              aria-label={`Open ${shotAlt(title, index, total)}`}
            >
              <img src={shot} alt="" loading="lazy" decoding="async" />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        className="lightbox"
        aria-label={`${title} gallery`}
        onClose={onClose}
        onKeyDown={onKeyDown}
        onClick={(event) => {
          // A click on the backdrop lands on the <dialog> itself.
          if (event.target === event.currentTarget) dialog.current?.close()
        }}
      >
        {open !== null && (
          <figure className="lightbox-figure">
            <img src={shots[open]} alt={shotAlt(title, open, total)} decoding="async" />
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
    </>
  )
}
