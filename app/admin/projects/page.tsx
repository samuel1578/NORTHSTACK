import Link from 'next/link'
import { AdminHeader, AdminShell } from '@/components/admin/admin-shell'
import { adminProjects } from '@/lib/data'

export default function Projects() {
  return (
    <AdminShell title="Projects">
      <AdminHeader
        eyebrow="Content / 01"
        title="Projects"
        action={
          <Link href="/admin/projects/new" className="admin-button">
            + New project
          </Link>
        }
      />
      <table className="admin-table">
        <thead>
          <tr>
            <th>Archive</th>
            <th>Project</th>
            <th>Year</th>
            <th>Status</th>
            <th>Featured</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {adminProjects.map((project) => (
            <tr key={project.id}>
              <td>{project.archiveCode}</td>
              <td>
                <Link href={`/admin/projects/${project.id}`}>{project.title}</Link>
              </td>
              <td>{project.year}</td>
              <td>{project.status}</td>
              <td>{project.featured ? 'Yes' : 'No'}</td>
              <td>{project.updated}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminShell>
  )
}
