import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import SiteNav from '../components/SiteNav.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { loadSubmissions, updateSubmission, clearSubmissions } from '../data/submissionsStore.js'
import { enableBeatableSandbox, clearDemoOverlays, getSandboxInfo } from '../data/recordsStore.js'
import { formatMetric } from '../lib/precision.js'
import { clearPackings } from '../data/packingStore.js'
import './AuthPages.css'

export default function ManagerPage() {
  const { role } = useAuth()
  const [rows, setRows] = useState(() => loadSubmissions())
  const [cciRows, setCciRows] = useState(null)
  const [sandbox, setSandbox] = useState(() => getSandboxInfo())
  const [msg, setMsg] = useState('')

  useEffect(() => {
    import('../data/cci.json').then((m) => setCciRows(m.default.rows))
  }, [])

  if (role !== 'manager') return <Navigate to="/login" replace />

  function refresh() {
    setRows(loadSubmissions())
    setSandbox(getSandboxInfo())
  }

  return (
    <>
      <SiteNav active="manager" />
      <main className="auth-page wide">
        <h1>Submission queue</h1>
        <p className="lede">
          Auto-validated CCI uploads. Accept means the packing beat the stored record for that N.
        </p>
        <section className="manager-tools">
          <h2>Demo tools</h2>
          <p>
            To demonstrate an <strong>accept</strong>, weaken the N=37 record, then upload{' '}
            <a href="/samples/pck/cci37_record.txt" download>cci37_record.txt</a> as User.
          </p>
          <div className="tool-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!cciRows}
              onClick={() => {
                const rec = enableBeatableSandbox(cciRows)
                setMsg(`Sandbox on: N=37 radius weakened to ${formatMetric(rec.radius)} (real was ${formatMetric(rec.realRadius)}).`)
                refresh()
              }}
            >
              Enable beatable N=37 sandbox
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={async () => {
                clearDemoOverlays()
                clearSubmissions()
                refresh()
                try {
                  await clearPackings()
                  setMsg('Cleared demo records, stored packings and submission history.')
                } catch {
                  setMsg('Cleared demo records and submission history, but the browser could not clear stored packings.')
                }
              }}
            >
              Reset demo data
            </button>
            <Link className="btn btn-ghost" to="/submit">Upload as manager</Link>
          </div>
          {sandbox ? <p className="hint">Sandbox active: N={sandbox.n}, weak={formatMetric(sandbox.weak)}, real={formatMetric(sandbox.real)}</p> : null}
          {msg ? <p className="banner">{msg}</p> : null}
        </section>
        <section>
          <h2>History ({rows.length})</h2>
          {!rows.length ? (
            <p>Queue is empty.</p>
          ) : (
            <div className="table-wrap compact">
              <table className="results-table">
                <thead>
                  <tr>
                    <th>When</th><th>Submitter</th><th>File</th><th>N</th><th>Radius</th>
                    <th>Δ</th><th>Status</th><th>Reason</th><th>Hold</th><th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className={r.hold ? 'is-hold' : undefined}>
                      <td>{new Date(r.createdAt).toLocaleString()}</td>
                      <td className="left">{r.submitterName}</td>
                      <td className="left">{r.filename}</td>
                      <td>{r.n ?? '—'}</td>
                      <td>{r.radius != null ? formatMetric(r.radius) : '—'}</td>
                      <td>{r.delta != null && Number.isFinite(r.delta) ? r.delta.toExponential(3) : '—'}</td>
                      <td className={`status is-${r.status}`}>{r.status}</td>
                      <td className="left">{r.reason}</td>
                      <td>
                        <input
                          type="checkbox"
                          checked={!!r.hold}
                          onChange={(e) => { updateSubmission(r.id, { hold: e.target.checked }); refresh() }}
                          aria-label={`Hold ${r.filename}`}
                        />
                      </td>
                      <td className="left">
                        <input
                          className="note-input"
                          defaultValue={r.managerNote || ''}
                          placeholder="Note…"
                          onBlur={(e) => {
                            if (e.target.value !== (r.managerNote || '')) {
                              updateSubmission(r.id, { managerNote: e.target.value })
                              refresh()
                            }
                          }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  )
}
