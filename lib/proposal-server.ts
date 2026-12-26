import 'server-only'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { EmailMessage, SendResult } from '@/lib/email/brevo'
import { proposalNotification } from '@/lib/email/templates'
import {
  FILE_MIMES,
  MAX_FILE_BYTES,
  extensionOf,
  fileProblem,
  isProjectType,
  parseAnswers,
  type Answers,
  type FileInfo,
  type FormErrors,
  type ProjectType,
} from '@/lib/proposal-forms'
import { getProposal } from '@/lib/proposals'
import { hashIp } from '@/lib/quote-server'
import { contentType, forwardedFor, json, line, logFailureAs, parseObject, readBody } from '@/lib/request-server'

const MAX_BODY_BYTES = 64 * 1024
const HOUR = 60 * 60_000
export const MAX_PER_HOUR = 5

export type NewProposalRow = {
  proposal_slug: string
  project_type: ProjectType
  answers: Answers
  ip_hash: string | null
  user_agent: string | null
}
export type NewProposalFile = { submission_id: string; field: string; path: string; name: string; mime: string; size: number }
export type PendingFile = { id: string; field: string; path: string; mime: string }

export type ProposalDb = {
  countSince(ipHash: string, since: Date): Promise<number>
  insert(row: NewProposalRow): Promise<{ id: string; reference: string }>
  recordEmail(id: string, status: { notified_at: string | null; email_error: string | null }): Promise<void>
  /** Records the file and returns a signed address the browser can upload it to. */
  createUpload(file: NewProposalFile): Promise<string>
  /** Files announced but not yet checked. */
  pendingFiles(submissionId: string): Promise<PendingFile[]>
  /** The uploaded file, or null when it has not arrived. */
  download(path: string): Promise<Uint8Array | null>
  markStored(id: string, size: number): Promise<void>
  discard(file: PendingFile): Promise<void>
}

type BaseDeps = { db: ProposalDb; allowedOrigins: string[] }
export type SubmitDeps = BaseDeps & {
  mailer: (message: EmailMessage) => Promise<SendResult>
  now: () => number
  salt: string
  notifyTo: () => string
  defer: (task: () => Promise<void>) => void
}

export const logProposalFailure = (step: string, error: unknown) => logFailureAs('proposals', step, error)

const envelope = z.strictObject({
  slug: z.string().max(120),
  type: z.string().refine(isProjectType),
  answers: z.record(z.string(), z.unknown()),
  files: z.array(z.strictObject({ field: z.string().max(40), name: z.string().min(1).max(255), size: z.number().int() })).max(5),
  company_site: z.string().optional(),
})

/** The JSON body, or the response that refuses the request. */
async function readJson(request: Request, allowedOrigins: string[]): Promise<Record<string, unknown> | Response> {
  if (contentType(request) !== 'application/json') return json(415, { error: 'unsupported_media_type' })
  const origin = request.headers.get('origin')
  if (!origin || !allowedOrigins.includes(origin)) return json(403, { error: 'forbidden' })
  const text = await readBody(request, MAX_BODY_BYTES)
  if (text === null) return json(413, { error: 'too_large' })
  return parseObject(text) ?? json(400, { error: 'bad_request' })
}

/* ---------- Submitting a form ---------- */

export function createSubmitHandler(deps: SubmitDeps) {
  const { db, now, salt } = deps

  async function notify(saved: { id: string; reference: string }, type: ProjectType, answers: Answers, files: FileInfo[]) {
    let result: SendResult
    try {
      result = await deps.mailer({ ...proposalNotification({ ...saved, type, answers, files }), to: deps.notifyTo() })
    } catch (error) {
      result = { ok: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
    if (!result.ok) logProposalFailure('notification email', { code: 'email' })
    try {
      await db.recordEmail(saved.id, {
        notified_at: result.ok ? new Date(now()).toISOString() : null,
        email_error: result.ok ? null : result.error.slice(0, 500),
      })
    } catch (error) {
      logProposalFailure('email status update', error)
    }
  }

  /** A file that cannot be prepared is left out, so it never costs the client their answers. */
  async function prepareUploads(submissionId: string, slug: string, files: FileInfo[]) {
    const uploads = await Promise.all(
      files.map(async (file) => {
        const extension = extensionOf(file.name)
        try {
          const url = await db.createUpload({
            submission_id: submissionId,
            field: file.field,
            path: `${slug}/${submissionId}/${file.field}-${randomUUID()}.${extension}`,
            name: line(file.name, 255),
            mime: FILE_MIMES[extension],
            size: file.size,
          })
          return { field: file.field, url }
        } catch (error) {
          logProposalFailure('upload address', error)
          return null
        }
      }),
    )
    return uploads.filter((upload) => upload !== null)
  }

  return async function handleSubmit(request: Request): Promise<Response> {
    const body = await readJson(request, deps.allowedOrigins)
    if (body instanceof Response) return body

    if (body.company_site) {
      console.warn('[proposals] dropped as spam', { reason: 'honeypot' })
      return json(201, { reference: null })
    }
    const parsed = envelope.safeParse(body)
    if (!parsed.success || !isProjectType(parsed.data.type)) return json(400, { error: 'bad_request' })
    const { slug, type, files } = parsed.data
    if (!getProposal(slug)?.projects.some((project) => project.type === type)) return json(404, { error: 'not_found' })
    if (new Set(files.map((file) => file.field)).size !== files.length) return json(400, { error: 'bad_request' })

    const checked = parseAnswers(type, parsed.data.answers)
    const errors: FormErrors = checked.ok ? {} : checked.errors
    for (const file of files) {
      const problem = fileProblem(type, file)
      if (problem) errors[file.field] = problem
    }
    if (!checked.ok || Object.keys(errors).length) return json(422, { error: 'invalid', errors })

    try {
      const ip = forwardedFor(request.headers) || request.headers.get('x-real-ip')?.trim() || null
      const ipHash = ip ? hashIp(ip, salt) : null
      if (ipHash && (await db.countSince(ipHash, new Date(now() - HOUR))) >= MAX_PER_HOUR) return json(429, { error: 'rate_limited' })

      const saved = await db.insert({
        proposal_slug: slug,
        project_type: type,
        answers: checked.answers,
        ip_hash: ipHash,
        user_agent: line(request.headers.get('user-agent'), 300) || null,
      })
      deps.defer(() => notify(saved, type, checked.answers, files))
      const uploads = await prepareUploads(saved.id, slug, files)
      return json(201, { reference: saved.reference, submissionId: saved.id, uploads })
    } catch (error) {
      logProposalFailure('save', error)
      return json(500, { error: 'server' })
    }
  }
}

/* ---------- Checking uploaded files ---------- */

const startsWith = (bytes: Uint8Array, signature: number[], at = 0) => signature.every((byte, index) => bytes[at + index] === byte)

/** True when the first bytes match the type, so a renamed file is caught. */
export function matchesType(bytes: Uint8Array, mime: string): boolean {
  switch (mime) {
    case FILE_MIMES.pdf:
      return startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])
    case FILE_MIMES.docx:
      return startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])
    case FILE_MIMES.png:
      return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47])
    case FILE_MIMES.jpg:
      return startsWith(bytes, [0xff, 0xd8, 0xff])
    case FILE_MIMES.webp:
      return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
    default:
      return false
  }
}

/** Checks the files of one submission after the browser uploads them. Its random id is only known to the sender. */
export function createFilesHandler({ db, allowedOrigins }: BaseDeps) {
  return async function handleFiles(request: Request): Promise<Response> {
    const body = await readJson(request, allowedOrigins)
    if (body instanceof Response) return body
    const id = z.uuid().safeParse(body.submissionId)
    if (!id.success) return json(400, { error: 'bad_request' })
    try {
      const stored: string[] = []
      for (const file of await db.pendingFiles(id.data)) {
        const bytes = await db.download(file.path)
        if (!bytes) continue
        if (bytes.byteLength > MAX_FILE_BYTES || !matchesType(bytes, file.mime)) {
          await db.discard(file)
          continue
        }
        await db.markStored(file.id, bytes.byteLength)
        stored.push(file.field)
      }
      return json(200, { stored })
    } catch (error) {
      logProposalFailure('file check', error)
      return json(500, { error: 'server' })
    }
  }
}
