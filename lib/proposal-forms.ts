import { z } from 'zod'

/* Proposal intake forms: questions, validation and plain-text formatting. Shared by the browser and the server. */

export type ProjectType = 'crypto_academic' | 'legal_site'
export type Plan = { name: string; min: string; max: string }
export type AnswerValue = string | boolean | string[] | Plan[]
export type Answers = Record<string, AnswerValue>
export type FormErrors = Record<string, string>

type Base = { key: string; label: string; required?: boolean; hint?: string; full?: boolean }
export type Field = Base &
  (
    | { kind: 'text' | 'email' | 'tel' | 'date' | 'number' | 'textarea'; placeholder?: string; autoComplete?: string }
    | { kind: 'radio' | 'checks' | 'select'; options: readonly string[] }
    | { kind: 'consent' }
    | { kind: 'file'; extensions: readonly string[] }
    | { kind: 'plans' }
    | { kind: 'sortable'; placeholder?: string }
  )
export type Question = { number: string; title: string; fields: Field[] }

/* ---------- Files ---------- */

export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const FILE_MIMES: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}
const IMAGES = ['png', 'jpg', 'jpeg', 'webp'] as const
const DOCUMENTS = ['pdf', 'docx', ...IMAGES] as const

export type FileInfo = { field: string; name: string; size: number }

export const extensionOf = (name: string) => /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() ?? ''

/** What is wrong with a chosen file, or null. The type is read from the extension: some systems send no type for DOCX. */
export function fileProblem(type: ProjectType, file: FileInfo): string | null {
  const field = fieldsOf(type).find((f) => f.key === file.field)
  if (!field || field.kind !== 'file') return 'This file does not belong to the form.'
  if (!field.extensions.includes(extensionOf(file.name))) {
    return `Use one of these file types: ${field.extensions.filter((e) => e !== 'jpeg').join(', ').toUpperCase()}.`
  }
  if (file.size <= 0) return 'This file is empty. Choose another one.'
  if (file.size > MAX_FILE_BYTES) return 'This file is over 10 MB. Choose a smaller one.'
  return null
}

/* ---------- Questions ---------- */

const YES_NO = ['Yes', 'No'] as const
const EMAILS = ['Sign-up', 'Deposit updates', 'Case updates', 'Login alerts'] as const
const DEMO = ['Live demo link', 'Local presentation'] as const
/** Placeholder ranges: adjust to match how the studio quotes. */
const BUDGETS = ['Under GHS 3,000', 'GHS 3,000 – 6,000', 'GHS 6,000 – 10,000', 'Over GHS 10,000', 'Not sure yet'] as const
const PAYMENT = ['50% upfront, 50% on delivery', 'Other'] as const
const PALETTE = ['Yes, navy and gold', 'No, something else'] as const
const CLIENTS = ['Individuals', 'Businesses', 'Diaspora'] as const
const MODES = ['Phone', 'Video', 'In person'] as const
const DESTINATIONS = ['Email', 'WhatsApp'] as const
const MAINTAINERS = ['The lawyer', 'Office staff', 'A Northstack plan'] as const

export const FORMS: Record<ProjectType, { title: string; short: string; questions: Question[] }> = {
  crypto_academic: {
    title: 'Academic crypto platform',
    short: 'Project A',
    questions: [
      {
        number: '01',
        title: 'Which school, course and supervisor is this for?',
        fields: [
          { key: 'school', label: 'School', kind: 'text', required: true },
          { key: 'course', label: 'Course', kind: 'text', required: true },
          { key: 'supervisor', label: 'Supervisor', kind: 'text', required: true },
          { key: 'briefFile', label: 'Project brief or marking rubric', kind: 'file', extensions: DOCUMENTS, full: true },
        ],
      },
      {
        number: '02',
        title: 'When is it due?',
        fields: [
          { key: 'deadline', label: 'Submission or defense date', kind: 'date', required: true },
          { key: 'writtenReport', label: 'Written report needed?', kind: 'radio', options: YES_NO, required: true },
        ],
      },
      {
        number: '03',
        title: 'Testnet-only build',
        fields: [{ key: 'testnetAgreed', label: 'I agree to a testnet-only build, with no real funds.', kind: 'consent', required: true, full: true }],
      },
      {
        number: '04',
        title: 'Platform name and look',
        fields: [
          { key: 'platformName', label: 'Platform name', kind: 'text' },
          { key: 'colours', label: 'Colour preferences', kind: 'text' },
          { key: 'logoFile', label: 'Logo', kind: 'file', extensions: IMAGES, full: true },
        ],
      },
      {
        number: '05',
        title: 'Investment plans',
        fields: [
          { key: 'plans', label: 'Plans, with minimum and maximum deposit in test bitcoin (tBTC)', kind: 'plans', required: true, full: true },
        ],
      },
      {
        number: '06',
        title: 'Admins',
        fields: [
          { key: 'adminCount', label: 'Number of admins', kind: 'number' },
          { key: 'adminRoles', label: 'Super Admin and Reviewer roles needed?', kind: 'radio', options: YES_NO },
        ],
      },
      {
        number: '07',
        title: 'Recovery cases',
        fields: [
          { key: 'evidenceUploads', label: 'Should users upload evidence?', kind: 'radio', options: YES_NO, full: true },
          { key: 'reportingBodies', label: 'Official reporting bodies to list', kind: 'textarea', full: true },
        ],
      },
      { number: '08', title: 'Emails to send', fields: [{ key: 'emails', label: 'Choose all that apply', kind: 'checks', options: EMAILS, full: true }] },
      {
        number: '09',
        title: 'How will you present it?',
        fields: [{ key: 'demo', label: 'Choose one', kind: 'radio', options: DEMO, required: true, full: true }],
      },
      {
        number: '10',
        title: 'Budget and payment terms',
        fields: [
          { key: 'budget', label: 'Budget range', kind: 'select', options: BUDGETS, required: true },
          { key: 'payment', label: 'Payment terms', kind: 'radio', options: PAYMENT, required: true, full: true },
          { key: 'paymentOther', label: 'If other, what would work for you?', kind: 'text', full: true },
        ],
      },
    ],
  },
  legal_site: {
    title: 'Law practice website',
    short: 'Project B',
    questions: [
      {
        number: '01',
        title: 'About the lawyer',
        fields: [
          { key: 'lawyerName', label: "Lawyer's full name", kind: 'text', required: true },
          { key: 'callYear', label: 'Year called to the Bar', kind: 'number', required: true },
          { key: 'firmName', label: 'Chambers or firm name', kind: 'text', required: true },
        ],
      },
      {
        number: '02',
        title: 'Office contact details',
        fields: [
          { key: 'officeAddress', label: 'Office address (Accra)', kind: 'text', required: true, full: true },
          { key: 'phone', label: 'Phone', kind: 'tel', required: true },
          { key: 'whatsapp', label: 'WhatsApp', kind: 'tel', required: true },
          { key: 'email', label: 'Email', kind: 'email', required: true },
        ],
      },
      {
        number: '03',
        title: 'Practice areas',
        fields: [
          {
            key: 'practiceAreas',
            label: 'Most important first',
            kind: 'sortable',
            placeholder: 'e.g. Land and property',
            required: true,
            full: true,
          },
        ],
      },
      {
        number: '04',
        title: 'Profile',
        fields: [
          { key: 'photoFile', label: 'Professional photo', kind: 'file', extensions: IMAGES, full: true },
          { key: 'bio', label: 'Short bio', kind: 'textarea', full: true },
          { key: 'education', label: 'Education', kind: 'textarea', full: true },
          { key: 'memberships', label: 'Memberships, e.g. Ghana Bar Association', kind: 'textarea', full: true },
        ],
      },
      {
        number: '05',
        title: 'Logo and colours',
        fields: [
          { key: 'logoFile', label: 'Existing logo', kind: 'file', extensions: IMAGES, full: true },
          { key: 'palette', label: 'Is navy and gold OK?', kind: 'radio', options: PALETTE, full: true },
        ],
      },
      {
        number: '06',
        title: 'Who are the clients?',
        fields: [{ key: 'targetClients', label: 'Choose all that apply', kind: 'checks', options: CLIENTS, full: true }],
      },
      {
        number: '07',
        title: 'Consultations',
        fields: [
          { key: 'consultationModes', label: 'How are consultations held?', kind: 'checks', options: MODES, required: true, full: true },
          { key: 'requestDestinations', label: 'Where should requests go?', kind: 'checks', options: DESTINATIONS, required: true, full: true },
        ],
      },
      {
        number: '08',
        title: 'Professional conduct',
        fields: [
          {
            key: 'complianceAgreed',
            label: 'I agree the copy will follow legal advertising and conduct rules.',
            kind: 'consent',
            required: true,
            full: true,
          },
        ],
      },
      {
        number: '09',
        title: 'Domain and email',
        fields: [
          { key: 'hasDomain', label: 'Existing domain?', kind: 'radio', options: YES_NO },
          { key: 'hasBusinessEmail', label: 'Existing business email?', kind: 'radio', options: YES_NO },
          { key: 'preferredDomain', label: 'Current or preferred domain', kind: 'text', placeholder: 'e.g. mensahchambers.com', full: true },
        ],
      },
      {
        number: '10',
        title: 'Launch and upkeep',
        fields: [
          { key: 'launchDate', label: 'Target launch date', kind: 'date', required: true },
          { key: 'maintainer', label: 'Who will maintain the content?', kind: 'radio', options: MAINTAINERS, required: true, full: true },
        ],
      },
    ],
  },
}

export const isProjectType = (value: unknown): value is ProjectType => typeof value === 'string' && Object.hasOwn(FORMS, value)
export const fieldsOf = (type: ProjectType): Field[] => FORMS[type].questions.flatMap((question) => question.fields)

export function emptyAnswers(type: ProjectType): Answers {
  const answers: Answers = {}
  for (const field of fieldsOf(type)) {
    if (field.kind === 'file') continue
    if (field.kind === 'consent') answers[field.key] = false
    else if (field.kind === 'checks') answers[field.key] = []
    else if (field.kind === 'sortable') answers[field.key] = ['']
    else if (field.kind === 'plans') answers[field.key] = [{ name: '', min: '', max: '' }]
    else answers[field.key] = ''
  }
  return answers
}

/* ---------- Validation ---------- */

/** Drops control characters (Postgres refuses NUL) and broken emoji halves. Line breaks stay. */
const clean = (value: string) =>
  value
    .replace(/\r\n?/g, '\n')
    .replace(/[^\P{Cc}\n]+/gu, ' ')
    .replace(/\p{Cs}/gu, '')
    .trim()

const optional = (max = 200) => z.string().transform(clean).pipe(z.string().max(max, `Keep this under ${max} characters.`))
const need = (message: string, max = 200) =>
  z.string().transform(clean).pipe(z.string().min(1, message).max(max, `Keep this under ${max} characters.`))
const pick = (options: readonly string[], message: string) => z.enum(options as [string, ...string[]], { error: message })
const maybePick = (options: readonly string[]) => z.union([z.literal(''), pick(options, 'Choose one of the options.')])
const many = (options: readonly string[]) => z.array(pick(options, 'Choose from the options.')).max(options.length)
const phone = (message: string) => z.string().transform(clean).pipe(z.string().regex(/^(?=(?:\D*\d){9,15}\D*$)\+?[\d\s().-]+$/, message))
const amount = /^\d{1,8}(\.\d{1,8})?$/

const plan = z.strictObject({ name: z.string().transform(clean).pipe(z.string().max(80)), min: z.string().trim().max(20), max: z.string().trim().max(20) })
const plans = z
  .array(plan)
  .max(10, 'Add up to 10 plans.')
  .transform((rows) => rows.filter((row) => row.name || row.min || row.max))
  .superRefine((rows, ctx) => {
    if (!rows.length) return ctx.addIssue({ code: 'custom', message: 'Add at least one plan.' })
    rows.forEach((row, index) => {
      const at = `Plan ${index + 1}`
      if (!row.name) ctx.addIssue({ code: 'custom', message: `${at}: enter a name.` })
      else if (!amount.test(row.min) || !amount.test(row.max)) {
        ctx.addIssue({ code: 'custom', message: `${at}: enter the minimum and maximum as numbers, e.g. 0.001.` })
      } else if (Number(row.max) <= 0 || Number(row.min) > Number(row.max)) {
        ctx.addIssue({ code: 'custom', message: `${at}: the maximum must be above zero and at least the minimum.` })
      }
    })
  })

const cryptoSchema = z
  .strictObject({
    school: need('Enter the school.'),
    course: need('Enter the course.'),
    supervisor: need("Enter the supervisor's name."),
    deadline: z.iso.date('Choose the submission or defense date.'),
    writtenReport: pick(YES_NO, 'Say whether a written report is needed.'),
    testnetAgreed: z.literal(true, 'Tick the box to agree to a testnet-only build.'),
    platformName: optional(),
    colours: optional(),
    plans,
    adminCount: z.string().trim().regex(/^([1-9]\d?)?$/, 'Enter a number from 1 to 99, or leave it blank.'),
    adminRoles: maybePick(YES_NO),
    evidenceUploads: maybePick(YES_NO),
    reportingBodies: optional(1500),
    emails: many(EMAILS),
    demo: pick(DEMO, 'Choose how you will present it.'),
    budget: pick(BUDGETS, 'Choose a budget range.'),
    payment: pick(PAYMENT, 'Choose the payment terms.'),
    paymentOther: optional(300),
  })
  .refine((a) => a.payment !== 'Other' || a.paymentOther !== '', {
    path: ['paymentOther'],
    message: 'Tell us which payment terms would work.',
  })

const legalSchema = z.strictObject({
  lawyerName: need("Enter the lawyer's full name."),
  callYear: z.string().trim().regex(/^(19|20)\d{2}$/, 'Enter the year as four digits, e.g. 2008.'),
  firmName: need('Enter the chambers or firm name.'),
  officeAddress: need('Enter the office address.', 300),
  phone: phone('Enter a valid phone number.'),
  whatsapp: phone('Enter a valid WhatsApp number.'),
  email: z.string().trim().max(254).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'),
  practiceAreas: z
    .array(optional(120))
    .max(15, 'Add up to 15 practice areas.')
    .transform((rows) => rows.filter(Boolean))
    .pipe(z.array(z.string()).min(1, 'Add at least one practice area.')),
  bio: optional(3000),
  education: optional(1500),
  memberships: optional(1500),
  palette: maybePick(PALETTE),
  targetClients: many(CLIENTS),
  consultationModes: many(MODES).min(1, 'Choose at least one way to hold consultations.'),
  requestDestinations: many(DESTINATIONS).min(1, 'Choose where requests should go.'),
  complianceAgreed: z.literal(true, 'Tick the box to agree to the conduct rules.'),
  hasDomain: maybePick(YES_NO),
  hasBusinessEmail: maybePick(YES_NO),
  preferredDomain: optional(253),
  launchDate: z.iso.date('Choose a target launch date.'),
  maintainer: pick(MAINTAINERS, 'Choose who will maintain the content.'),
})

/** Checked answers, or one message per field. Unknown keys are refused. */
export function parseAnswers(type: ProjectType, input: unknown): { ok: true; answers: Answers } | { ok: false; errors: FormErrors } {
  const result = (type === 'crypto_academic' ? cryptoSchema : legalSchema).safeParse(input)
  if (result.success) return { ok: true, answers: result.data as Answers }
  const errors: FormErrors = {}
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? 'form')
    errors[key] ??= issue.message
  }
  return { ok: false, errors }
}

/** A saved draft laid over empty answers. Anything of the wrong shape, e.g. from an older version, is ignored. */
export function restoreDraft(type: ProjectType, saved: unknown): Answers {
  const answers = emptyAnswers(type)
  if (!saved || typeof saved !== 'object') return answers
  const isPlan = (row: unknown): row is Plan =>
    !!row && typeof row === 'object' && ['name', 'min', 'max'].every((k) => typeof (row as Record<string, unknown>)[k] === 'string')
  for (const field of fieldsOf(type)) {
    const value = (saved as Record<string, unknown>)[field.key]
    if (!(field.key in answers) || value === undefined) continue
    if (field.kind === 'plans') {
      if (Array.isArray(value) && value.length && value.every(isPlan)) answers[field.key] = value
    } else if (field.kind === 'checks' || field.kind === 'sortable') {
      const isList = Array.isArray(value) && value.every((item) => typeof item === 'string')
      if (isList && (value.length || field.kind === 'checks')) answers[field.key] = value
    } else if (typeof value === typeof answers[field.key]) answers[field.key] = value as string | boolean
  }
  return answers
}

/* ---------- Formatting ---------- */

function display(value: AnswerValue): string {
  if (typeof value === 'boolean') return value ? 'Agreed' : ''
  if (typeof value === 'string') return value
  return value
    .map((item, index) => (typeof item === 'string' ? item : `${index + 1}. ${item.name}: ${item.min} to ${item.max} tBTC`))
    .filter(Boolean)
    .join(typeof value[0] === 'string' ? ', ' : '\n')
}

/** Label and value for each answer that was given. */
export function answerRows(type: ProjectType, answers: Answers): Array<[string, string]> {
  return FORMS[type].questions.flatMap((question) =>
    question.fields.flatMap((field): Array<[string, string]> => {
      if (field.kind === 'file' || !(field.key in answers)) return []
      const value = display(answers[field.key])
      const label = ['Choose one', 'Choose all that apply', 'Most important first'].includes(field.label) ? question.title : field.label
      return value ? [[label, value]] : []
    }),
  )
}

export const formatAnswers = (type: ProjectType, answers: Answers) =>
  [`${FORMS[type].short}: ${FORMS[type].title}`, '', ...answerRows(type, answers).map(([label, value]) => `${label}: ${value}`)].join('\n')
