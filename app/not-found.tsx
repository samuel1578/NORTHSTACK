import Link from 'next/link'

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="page-frame not-found">
      <span className="mono accent-text">NS / 404</span>
      <h1 className="not-found-title">
        Record
        <br />
        not found
      </h1>
      <div className="not-found-links">
        <Link href="/">Return to index →</Link>
        <Link href="/work">View work →</Link>
      </div>
    </main>
  )
}
