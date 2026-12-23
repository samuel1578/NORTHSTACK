import 'server-only'
import { required } from '@/lib/env-public'

/** Server settings and secrets. Read when used, not at import, so a build works without them. */
export const serverEnv = {
  supabaseSecretKey: () => required('SUPABASE_SECRET_KEY', process.env.SUPABASE_SECRET_KEY),
  quoteIpSalt: () => required('QUOTE_IP_SALT', process.env.QUOTE_IP_SALT),
  quoteNotifyTo: () => required('QUOTE_NOTIFY_TO', process.env.QUOTE_NOTIFY_TO),
  brevoApiKey: () => required('BREVO_API_KEY', process.env.BREVO_API_KEY),
  brevoSenderEmail: () => required('BREVO_SENDER_EMAIL', process.env.BREVO_SENDER_EMAIL),
  brevoSenderName: () => process.env.BREVO_SENDER_NAME || 'NorthStack',
}

/** Origins the contact form may post from: the site with and without www, this Vercel deployment, and localhost in development. */
export function allowedOrigins(): string[] {
  const origins = new Set<string>()
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    const { origin, protocol, host } = new URL(process.env.NEXT_PUBLIC_SITE_URL)
    origins.add(origin)
    if (host.includes('.')) {
      const apex = host.replace(/^www\./, '')
      origins.add(`${protocol}//${apex}`)
      origins.add(`${protocol}//www.${apex}`)
    }
  }
  // Set by Vercel, without a protocol.
  for (const host of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]) {
    if (host) origins.add(`https://${host}`)
  }
  if (process.env.NODE_ENV === 'development') origins.add('http://localhost:3000')
  return [...origins]
}
