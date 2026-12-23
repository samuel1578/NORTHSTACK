import Link from 'next/link'
import { AdminHeader, AdminShell } from '@/components/admin/admin-shell'
import { adminProjects, deliveryLabels, projectGroups } from '@/lib/data'

const groupLabels = Object.fromEntries(projectGroups.map((group) => [group.value, group.label])) as Record<string, string>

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
            <th>Period</th>
            <th>Group</th>
            <th>Delivery</th>
            <th>Status</th>
            <th>Featured</th>
          </tr>
        </thead>
        <tbody>
          {adminProjects.map((project) => (
            <tr key={project.id}>
              <td>{project.archiveCode}</td>
              <td>
                <Link href={`/admin/projects/${project.id}`}>{project.title}</Link>
              </td>
              <td>{project.period}</td>
              <td>{groupLabels[project.group]}</td>
              <td>{deliveryLabels[project.delivery]}</td>
              <td>{project.status}</td>
              <td>{project.featured ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminShell>
  )
}
