import type { Metadata } from 'next'
import { PageFrame } from '@/components/public/archive-shell'
import { projectArt } from '@/lib/data'
import { pageMetadata } from '@/lib/site'

export const metadata: Metadata = pageMetadata({
  title: 'The Lab',
  description: 'Field notes from Northstack Collective: small studies in motion, interaction, and designed systems.',
  path: '/lab',
})

const experiments = [
  { code: 'LAB-001', topic: 'Cursor studies', title: 'A softer machine.', art: 'experiment' },
  { code: 'LAB-002', topic: 'Spatial index', title: 'The shape of finding.', art: 'brytwin' },
]

export default function Lab() {
  return (
    <PageFrame eyebrow="04 / Field notes" title="The Lab">
      <div className="intro">
        <span className="mono">Experiments / 2026</span>
        <p>Small studies in motion, interaction, and the quiet intelligence of designed systems.</p>
      </div>
      <div className="case-grid lab-grid">
        {experiments.map((experiment) => (
          <div key={experiment.code}>
            <div className="project-art" style={projectArt(experiment.art)} />
            <span className="mono">
              {experiment.code} / {experiment.topic}
            </span>
            <h2 className="lab-title">{experiment.title}</h2>
          </div>
        ))}
      </div>
    </PageFrame>
  )
}
