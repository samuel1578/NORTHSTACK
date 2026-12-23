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
