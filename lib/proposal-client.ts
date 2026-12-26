import { FILE_MIMES, extensionOf, type Answers, type FormErrors, type ProjectType } from '@/lib/proposal-forms'

/* What the proposal page does in the browser: saving drafts, sending answers, uploading files. */

/** localStorage that never throws: it can be full, blocked or missing. */
export const store = {
  read(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  /** False when the browser refused to save. */
  write(key: string, value: string | null): boolean {
    try {
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, value)
      return true
    } catch {
      return false
    }
  },
}

export type Upload = { field: string; url: string }
export type SubmitOutcome =
  | { ok: true; reference: string; submissionId: string; uploads: Upload[] }
  | { ok: false; reason: 'invalid'; errors: FormErrors }
  | { ok: false; reason: 'rate_limited' | 'network' | 'server' }

const post = (url: string, body: unknown, timeout: number) =>
  fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  })

/** Sends the answers. Never throws. */
export async function submitAnswers(input: {
  slug: string
  type: ProjectType
  answers: Answers
  files: Record<string, File>
  honeypot: string
}): Promise<SubmitOutcome> {
  let response: Response
  try {
    response = await post(
      '/api/proposals',
      {
        slug: input.slug,
        type: input.type,
        answers: input.answers,
        files: Object.entries(input.files).map(([field, file]) => ({ field, name: file.name, size: file.size })),
        company_site: input.honeypot,
      },
      20_000,
    )
  } catch {
    return { ok: false, reason: 'network' }
  }
  if (response.status === 429) return { ok: false, reason: 'rate_limited' }
  const body = await response.json().catch(() => null)
  // No reference means nothing was saved, so it must not look like success.
  if (response.status === 201 && typeof body?.reference === 'string') {
    return { ok: true, reference: body.reference, submissionId: body.submissionId, uploads: body.uploads ?? [] }
  }
  if (response.status === 422 && body?.errors) return { ok: false, reason: 'invalid', errors: body.errors }
  return { ok: false, reason: 'server' }
}

/** Uploads the files, then asks the server to check them. Returns the names of files that did not make it. */
export async function uploadFiles(submissionId: string, uploads: Upload[], files: Record<string, File>): Promise<string[]> {
  await Promise.all(
    uploads.map(async ({ field, url }) => {
      const file = files[field]
      if (!file) return
      try {
        await fetch(url, {
          method: 'PUT',
          headers: { 'content-type': FILE_MIMES[extensionOf(file.name)] },
          body: file,
          signal: AbortSignal.timeout(180_000),
        })
      } catch {
        // The check below reports it as missing.
      }
    }),
  )
  let stored: string[] = []
  try {
    const response = await post('/api/proposals/files', { submissionId }, 60_000)
    if (response.ok) stored = (await response.json()).stored ?? []
  } catch {
    // Unconfirmed files are treated as missing.
  }
  return Object.entries(files)
    .filter(([field]) => !stored.includes(field))
    .map(([, file]) => file.name)
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
