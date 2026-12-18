import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AdminHeader, AdminShell, Field } from '@/components/admin/admin-shell'
import { adminProjects, getFeaturedProjects, taxonomy } from '@/lib/data'
import { site } from '@/lib/site'

type Props = { params: Promise<{ section: string }> }

/** Known sections and their titles. Titles match the `adminNav` labels so the active link highlights. */
const sections = {
  media: 'Media Library',
  taxonomy: 'Taxonomy',
  homepage: 'Homepage Curation',
  'site-settings': 'Site Settings',
} as const

type Section = keyof typeof sections

const isSection = (value: string): value is Section => Object.hasOwn(sections, value)

export const dynamicParams = false

export function generateStaticParams() {
  return Object.keys(sections).map((section) => ({ section }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params
  return isSection(section) ? { title: sections[section] } : {}
}

/** Every cover in the archive, as the media library would list them. */
const mediaAssets = adminProjects.flatMap((project) => {
  const { cover, coverWidth, coverHeight } = project.assets
  return cover ? [{ id: project.id, src: cover, title: project.title, width: coverWidth, height: coverHeight }] : []
})

function TaxonomyPanel() {
  return (
    <div className="admin-grid admin-grid-2">
      {Object.entries(taxonomy).map(([name, items]) => (
        <div className="admin-section" key={name}>
          <h2>{name}</h2>
          {items.map((item) => (
            <div className="editor-block" key={item}>
              {item}
              <span aria-hidden="true">···</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function MediaPanel() {
  return (
    <>
      <div className="admin-actions">
        <button type="button" className="admin-button">
          Upload media
        </button>
        <button type="button" className="admin-button secondary">
          Filter: All types
        </button>
      </div>
      <div className="case-grid media-grid">
        {mediaAssets.map((asset) => (
          <figure className="media-asset" key={asset.id}>
            <img src={asset.src} width={asset.width} height={asset.height} alt={asset.title} loading="lazy" decoding="async" />
            <figcaption className="mono">
              {asset.src} / {asset.width} × {asset.height}
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  )
}

function HomepagePanel() {
  const featured = getFeaturedProjects(3)
  return (
    <div className="admin-section">
      <h2>Selected work</h2>
      <div className="block-list">
        {featured.map((project, index) => (
          <div className="editor-block" key={project.id}>
            <span>
              {String(index + 1).padStart(2, '0')} / {project.archiveCode} / {project.title}
            </span>
            <span aria-hidden="true">↑ ↓ ···</span>
          </div>
        ))}
      </div>
      <p className="admin-note">Placeholder. We will connect homepage curation when the CMS lands.</p>
    </div>
  )
}

function SettingsPanel() {
  return (
    <div className="admin-section">
      <div className="admin-editor-grid">
        <Field label="Brand name" value={site.name} />
        <Field label="Contact email" type="email" value={site.contact.email ?? ''} />
        <Field label="Studio description" value="Product Design / Engineering / Digital Systems" full area />
        <Field label="GitHub" type="url" value={site.contact.github ?? ''} />
        <Field label="LinkedIn" type="url" value={site.contact.linkedin ?? ''} />
        <Field label="Availability status" value={site.availability.label} />
      </div>
    </div>
  )
}

export default async function AdminSection({ params }: Props) {
  const { section } = await params
  if (!isSection(section)) notFound()
  const title = sections[section]

  return (
    <AdminShell title={title}>
      <AdminHeader eyebrow={`Configuration / ${section}`} title={title} />
      {section === 'taxonomy' && <TaxonomyPanel />}
      {section === 'media' && <MediaPanel />}
      {section === 'homepage' && <HomepagePanel />}
      {section === 'site-settings' && <SettingsPanel />}
    </AdminShell>
  )
}
