import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ParticleMark } from '@/components/brand/particle-mark'
import { PageFrame } from '@/components/public/archive-shell'
import { WorkArchive, WorkArchiveFallback } from '@/components/public/work-archive'
import { getPublishedProjects } from '@/lib/data'
import { pageMetadata } from '@/lib/site'

export const metadata: Metadata = pageMetadata({
  title: 'Selected work',
  description: 'The NorthStack Collective archive: product, commerce, and systems work we have designed and engineered.',
  path: '/work',
})

export default function Work() {
  const projects = getPublishedProjects()

  return (
    <PageFrame
      eyebrow="02 / Archive index"
      title="Selected work"
      aside={<ParticleMark className="work-mark" label="NorthStack N mark" />}
    >
      <Suspense fallback={<WorkArchiveFallback projects={projects} />}>
        <WorkArchive projects={projects} />
      </Suspense>
    </PageFrame>
  )
}
