import Link from 'next/link'
import { AdminHeader, AdminShell } from '@/components/admin/admin-shell'
import { adminProjects } from '@/lib/data'

const pad = (n: number) => String(n).padStart(2, '0')

export default function Admin() {
  const stats = [
    { label: 'Total projects', value: adminProjects.length },
    { label: 'Published', value: adminProjects.filter((p) => p.status === 'published').length },
    { label: 'Drafts', value: adminProjects.filter((p) => p.status === 'draft').length },
    { label: 'Archived', value: adminProjects.filter((p) => p.status === 'archived').length },
  ]

  return (
    <AdminShell>
      <AdminHeader eyebrow="Dashboard / 00" title="Overview" />
      <div className="admin-grid">
        {stats.map((stat) => (
          <div className="admin-stat" key={stat.label}>
            <strong>{pad(stat.value)}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </div>
      <div className="admin-section">
        <h2>Recent projects</h2>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Archive</th>
              <th>Project</th>
              <th>Status</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {adminProjects.slice(0, 3).map((project) => (
              <tr key={project.id}>
                <td>{project.archiveCode}</td>
                <td>
                  <Link href={`/admin/projects/${project.id}`}>{project.title}</Link>
                </td>
                <td>{project.status}</td>
                <td>{project.updated}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  )
}
