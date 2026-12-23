import type { Metadata } from 'next'
import { AdminHeader, AdminShell, Field } from '@/components/admin/admin-shell'
import { nextArchiveCode } from '@/lib/data'

export const metadata: Metadata = { title: 'New project' }

export default function NewProject() {
  return (
    <AdminShell title="Projects">
      <AdminHeader
        eyebrow="Content / New record"
        title="New project"
        action={
          <button type="button" className="admin-button">
            Save draft
          </button>
        }
      />

      <div className="admin-section">
        <h2>General</h2>
        <div className="admin-editor-grid">
          <Field label="Project name" />
          <Field label="Archive code" value={nextArchiveCode()} />
          <Field label="Slug" />
          <Field label="Client" />
          <Field label="Sector" />
          <Field label="Period" />
          <Field label="Live URL" type="url" />
          <Field label="One-liner" full area />
        </div>
      </div>

      <div className="admin-section">
        <h2>Publication</h2>
        <div className="admin-actions">
          <button type="button" className="admin-button">
            Save draft
          </button>
          <button type="button" className="admin-button secondary">
            Cancel
          </button>
        </div>
      </div>
    </AdminShell>
  )
}
