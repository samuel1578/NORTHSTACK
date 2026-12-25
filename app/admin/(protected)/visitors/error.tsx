'use client'

import { useEffect } from 'react'
import { AdminFrame } from '@/components/admin/admin-frame'

export default function VisitorsError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <AdminFrame title="Visitors">
      <div role="alert">
        <h1 className="admin-title">Visitors didn&apos;t load</h1>
        <p className="admin-empty">
          The database did not answer, or the visits migration has not been applied. {error.digest && `Error code: ${error.digest}`}
        </p>
        <button type="button" className="admin-button" onClick={() => retry()}>
          Try again
        </button>
      </div>
    </AdminFrame>
  )
}
