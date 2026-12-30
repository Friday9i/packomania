import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import JSZip from 'jszip'
import SiteNav from '../components/SiteNav.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { isPackingFile, parsePckText, validateEqualCirclesInCircle, judgeAgainstRecord } from '../lib/pck.js'
import { getBestForN, applyAcceptedRecord } from '../data/recordsStore.js'
import { savePacking, deletePacking } from '../data/packingStore.js'
import { addSubmission } from '../data/submissionsStore.js'
import './AuthPages.css'

async function readFilesFromInput(fileList) {
  const files = [...fileList]
  const texts = []
  for (const file of files) {
    if (/\.zip$/i.test(file.name)) {
      const zip = await JSZip.loadAsync(file)
      const entries = Object.values(zip.files).filter((f) => !f.dir && isPackingFile(f.name) && !/(^|\/)(__MACOSX\/|\._)/.test(f.name))
      if (!entries.length) {
        texts.push({ filename: file.name, error: 'Zip contains no .txt packing files.' })
        continue
      }
      for (const entry of entries) {
        texts.push({ filename: entry.name.split('/').pop(), text: await entry.async('string') })
      }
    } else if (isPackingFile(file.name)) {
      texts.push({ filename: file.name, text: await file.text() })
    } else {
      texts.push({ filename: file.name, error: 'Only .txt or .zip uploads are accepted.' })
    }
  }
  return texts
}

export default function SubmitPage() {
  const { user, role } = useAuth()
  const [cciRows, setCciRows] = useState(null)
  const [results, setResults] = useState([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    import('../data/cci.json').then((m) => setCciRows(m.default.rows))
  }, [])

  if (role === 'visitor') return <Navigate to="/login" replace />

  async function processUpload(fileList) {
    if (!cciRows) return
    setBusy(true)
    try {
      const payloads = await readFilesFromInput(fileList)
      const out = []
      for (const item of payloads) {
        if (item.error) {
          out.push(addSubmission({
            submitterId: user.id, submitterName: user.name, submitterEmail: user.email,
            filename: item.filename, family: 'cci', status: 'rejected', reason: item.error, n: null,
          }))
          continue
        }
        const parsed = parsePckText(item.text, item.filename)
        if (!parsed.ok) {
          out.push(addSubmission({
            submitterId: user.id, submitterName: user.name, submitterEmail: user.email,
            filename: item.filename, family: 'cci', status: 'rejected', reason: parsed.error, n: null,
          }))
          continue
        }
        const packing = parsed.packing
        const n = packing.n
        const validation = validateEqualCirclesInCircle(packing)
        const current = getBestForN(n, cciRows)
        const verdict = judgeAgainstRecord(packing, validation, current)
        if (verdict.status === 'accepted') {
          let packingId = null
          try {
            packingId = await savePacking(item.text)
          } catch {
            verdict.reason += ' The browser could not store the coordinates, so this packing cannot be downloaded.'
          }
          applyAcceptedRecord(n, { radius: packing.radius, density: validation.density, authors: packing.author, packingId })
          deletePacking(current?.packingId).catch(() => {})
        }
        out.push(addSubmission({
          submitterId: user.id, submitterName: user.name, submitterEmail: user.email,
          filename: item.filename, family: 'cci', status: verdict.status, reason: verdict.reason,
          n, radius: packing.radius, authorLine: packing.author,
          previousRadius: verdict.previous, delta: verdict.delta, metric: verdict.metric,
        }))
      }
      setResults(out)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <SiteNav active="submit" />
      <main className="auth-page">
        <h1>Submit packing (CCI)</h1>
        <p className="lede">
          Equal circles in a circle only for this demo. One <code>.txt</code> file per packing, or a <code>.zip</code> of them. Format: line 1 radius, line 2 author(s), then
          x y centers (container radius 1 at origin). The column layout of downloaded files also works. See{' '}
          <a href="https://www.packomania.com/hints.html" target="_blank" rel="noreferrer">hints</a>.
        </p>
        <div className="upload-panel">
          <label className="upload-drop">
            <span>{busy ? 'Checking…' : 'Drop .txt / .zip or click to choose'}</span>
            <input
              type="file"
              accept=".txt,.pck,.zip,application/zip"
              multiple
              disabled={busy || !cciRows}
              onChange={(e) => {
                if (e.target.files?.length) processUpload(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
          <p className="hint">
            Sample files:{' '}
            <a href="/samples/pck/cci8_worse.txt" download>worse</a>,{' '}
            <a href="/samples/pck/cci8_overlap.txt" download>overlap</a>,{' '}
            <a href="/samples/pck/cci37_record.txt" download>cci37 (after Manager enables sandbox)</a>.
          </p>
        </div>
        {results.length ? (
          <section className="result-list">
            <h2>Latest batch</h2>
            <ul>
              {results.map((r) => (
                <li key={r.id} className={`result-item is-${r.status}`}>
                  <strong>{r.filename}</strong> — <em>{r.status}</em>
                  {r.n != null ? ` · N=${r.n}` : ''}
                  <div>{r.reason}</div>
                </li>
              ))}
            </ul>
            <p>
              <Link to="/my-submissions">View all my submissions</Link>
              {role === 'manager' ? <>{' · '}<Link to="/manager">Open manager queue</Link></> : null}
            </p>
          </section>
        ) : null}
      </main>
    </>
  )
}
