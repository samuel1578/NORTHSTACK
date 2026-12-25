import type { MetadataRoute } from 'next'
import { getPublishedProjects } from '@/lib/data'
import { site } from '@/lib/site'

const staticPaths = ['/', '/work', '/profile', '/lab', '/contact', '/privacy']

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = staticPaths.map((path) => ({ url: `${site.url}${path === '/' ? '' : path}` }))
  const projects = getPublishedProjects().map((project) => ({ url: `${site.url}/work/${project.slug}` }))
  return [...pages, ...projects]
}
