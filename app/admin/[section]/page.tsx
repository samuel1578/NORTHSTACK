import { AdminHeader, AdminShell, Field } from '@/components/admin/admin-shell'
import { taxonomy } from '@/lib/data'
import { site } from '@/lib/site'

type Props = { params: Promise<{ section: string }> }

const mediaAssets = [
  { kind: 'pleasure', color: '#7f9557' },
  { kind: 'hammah', color: '#a55c67' },
  { kind: 'brytwin', color: '#6684b7' },
  { kind: 'experiment', color: '#8a64a1' },
]

const toTitle = (section: string) =>
  section
    .replaceAll('-', ' ')
    .split(' ')
    .map((word) => (word[0]?.toUpperCase() ?? '') + word.slice(1))
    .join(' ')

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
        {mediaAssets.map((asset, index) => (
          <div className="media-asset" key={asset.kind}>
            <div className="project-art" style={{ background: asset.color }} />
            <span className="mono">asset-0{index + 1}.png / 1600 × 1000</span>
          </div>
        ))}
      </div>
    </>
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
  const title = toTitle(section)

  return (
    <AdminShell title={title}>
      <AdminHeader eyebrow={`Configuration / ${section}`} title={title} />
      {section === 'taxonomy' ? <TaxonomyPanel /> : section === 'media' ? <MediaPanel /> : <SettingsPanel />}
    </AdminShell>
  )
}
