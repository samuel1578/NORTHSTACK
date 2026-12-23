'use client'

import { useEffect } from 'react'
import { AdminFrame } from '@/components/admin/admin-frame'

export default function InquiriesError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <AdminFrame title="Inquiries">
      <div role="alert">
        <h1 className="admin-title">Inquiries didn&apos;t load</h1>
        <p className="admin-empty">
          The database did not answer. Your briefs are safe. {error.digest && `Error code: ${error.digest}`}
        </p>
        <button type="button" className="admin-button" onClick={() => retry()}>
          Try again
        </button>
      </div>
    </AdminFrame>
  )
}
