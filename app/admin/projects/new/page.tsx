import type { Metadata } from 'next'
import { AdminHeader, AdminShell, Field } from '@/components/admin/admin-shell'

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
          <Field label="Archive code" value="NS-005" />
          <Field label="Slug" />
          <Field label="Year" />
          <Field label="Category" />
          <Field label="Tagline" />
          <Field label="Summary" full area />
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
