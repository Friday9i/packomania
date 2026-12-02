import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import SiteNav from '../components/SiteNav.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { loadSubmissions } from '../data/submissionsStore.js'
import './AuthPages.css'

export default function MySubmissionsPage() {
  const { user, role } = useAuth()
  const [rows] = useState(() => loadSubmissions().filter((s) => s.submitterId === user.id))

  if (role !== 'user') {
    return <Navigate to={role === 'manager' ? '/manager' : '/login'} replace />
  }

  return (
    <>
      <SiteNav active="mine" />
      <main className="auth-page">
        <h1>My submissions</h1>
        <p className="lede">
          Status for packings you uploaded in this browser. <Link to="/submit">Upload another</Link>
        </p>
        {!rows.length ? (
          <p>No submissions yet.</p>
        ) : (
          <div className="table-wrap compact">
            <table className="results-table">
              <thead>
                <tr>
                  <th>When</th><th>File</th><th>N</th><th>Status</th><th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{new Date(r.createdAt).toLocaleString()}</td>
                    <td>{r.filename}</td>
                    <td>{r.n ?? '—'}</td>
                    <td className={`status is-${r.status}`}>{r.status}</td>
                    <td className="left">{r.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  )
}
