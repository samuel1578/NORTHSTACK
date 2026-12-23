import Link from 'next/link'
import { AdminHeader, AdminShell } from '@/components/admin/admin-shell'
import { adminProjects } from '@/lib/data'
import { countNewInquiries } from '@/lib/inquiries-server'

const pad = (n: number) => String(n).padStart(2, '0')

export default async function Admin() {
  const newInquiries = await countNewInquiries()
  const stats = [
    { label: 'Total projects · Preview', value: adminProjects.length },
    { label: 'Published · Preview', value: adminProjects.filter((p) => p.status === 'published').length },
    { label: 'Drafts · Preview', value: adminProjects.filter((p) => p.status === 'draft').length },
  ]

  return (
    <AdminShell>
      <AdminHeader eyebrow="Dashboard / 00" title="Overview" />
      <div className="admin-grid">
        <Link href="/admin/inquiries?status=new" className="admin-stat">
          <strong>{newInquiries === null ? '—' : pad(newInquiries)}</strong>
          <span>New inquiries</span>
        </Link>
        {stats.map((stat) => (
          <div className="admin-stat" key={stat.label}>
            <strong>{pad(stat.value)}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </div>
      <div className="admin-section">
        <h2>Recent projects · Preview</h2>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Archive</th>
              <th>Project</th>
              <th>Status</th>
              <th>Period</th>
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
                <td>{project.period}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  )
}
