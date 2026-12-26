import 'server-only'
import type { ProposalDb } from '@/lib/proposal-server'
import { createAdminClient } from '@/lib/supabase/admin'

const BUCKET = 'proposal-files'

/** Proposal storage with the secret key: the public forms have no database access of their own. */
export function createProposalDb(): ProposalDb {
  const supabase = createAdminClient()
  const submissions = () => supabase.from('proposal_submissions')
  const files = () => supabase.from('proposal_files')
  const bucket = () => supabase.storage.from(BUCKET)
  return {
    async countSince(ipHash, since) {
      const { count, error } = await submissions()
        .select('id', { count: 'exact', head: true })
        .eq('ip_hash', ipHash)
        .gte('created_at', since.toISOString())
      if (error) throw error
      // A failed HEAD request can come back without a parsed error, so a missing count is a failure too.
      if (count === null) throw new Error('No count returned')
      return count
    },
    async insert(row) {
      const { data, error } = await submissions().insert(row).select('id, reference').single()
      if (error) throw error
      return data
    },
    async recordEmail(id, status) {
      const { error } = await submissions().update(status).eq('id', id)
      if (error) throw error
    },
    async createUpload(file) {
      const { data, error } = await bucket().createSignedUploadUrl(file.path)
      if (error) throw error
      const { error: rowError } = await files().insert(file)
      if (rowError) throw rowError
      return data.signedUrl
    },
    async pendingFiles(submissionId) {
      const { data, error } = await files().select('id, field, path, mime').eq('submission_id', submissionId).is('stored_at', null)
      if (error) throw error
      return data
    },
    async download(path) {
      const { data, error } = await bucket().download(path)
      // Not uploaded yet, or not readable: either way it stays pending.
      return error ? null : new Uint8Array(await data.arrayBuffer())
    },
    async markStored(id, size) {
      const { error } = await files().update({ size, stored_at: new Date().toISOString() }).eq('id', id)
      if (error) throw error
    },
    async discard(file) {
      const { error } = await bucket().remove([file.path])
      if (error) throw error
      const { error: rowError } = await files().delete().eq('id', file.id)
      if (rowError) throw rowError
    },
  }
}
