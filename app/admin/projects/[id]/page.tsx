import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AdminHeader, AdminShell, Field } from '@/components/admin/admin-shell'
import { archiveBlocks, getProjectById } from '@/lib/data'
import { site } from '@/lib/site'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const project = getProjectById(id)
  return { title: project ? `Edit ${project.title}` : 'Project not found' }
}

export default async function Editor({ params }: Props) {
  const { id } = await params
  const project = getProjectById(id)
  if (!project) notFound()

  return (
    <AdminShell title="Projects">
      <AdminHeader
        eyebrow={`Content / ${project.archiveCode}`}
        title={project.title}
        action={
          <div className="admin-actions">
            <button type="button" className="admin-button secondary">
              Preview
            </button>
            <button type="button" className="admin-button">
              Publish
            </button>
          </div>
        }
      />

      <div className="admin-section">
        <h2>General</h2>
        <div className="admin-editor-grid">
          <Field label="Project name" value={project.title} />
          <Field label="Client" value={project.client} />
          <Field label="Archive code" value={project.archiveCode} />
          <Field label="Slug" value={project.slug} />
          <Field label="Sector" value={project.sector} />
          <Field label="Location" value={project.location ?? ''} />
          <Field label="Period" value={project.period} />
          <Field label="Live URL" type="url" value={project.url ?? ''} />
          <Field label="One-liner" value={project.oneLiner} full area />
        </div>
      </div>

      <div className="admin-section">
        <h2>Case study blocks</h2>
        <div className="block-list">
          {archiveBlocks.map((block, index) => (
            <div className="editor-block" key={block}>
              <span>
                {String(index + 1).padStart(2, '0')} / {block}
              </span>
              <span aria-hidden="true">↑ ↓ ···</span>
            </div>
          ))}
        </div>
      </div>

      <div className="admin-section">
        <h2>SEO</h2>
        <div className="admin-editor-grid">
          <Field label="SEO title" value={`${project.title} — ${site.name}`} />
          <Field label="OG image" value={project.assets.cover ?? ''} />
          <Field label="Meta description" value={project.oneLiner} full area />
        </div>
      </div>
    </AdminShell>
  )
}
