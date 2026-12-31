import { useEffect, useState } from 'react'
import { formatMetric } from '../lib/precision.js'
import { loadPacking } from '../data/packingStore.js'
import { getArchive, getPacking, loadCatalogue, packingName, saveFile, tableToText } from '../lib/cciDownloads.js'

const TEXT = 'text/plain;charset=utf-8'

export default function CciDownloads({ rows, references }) {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)
  const [catalogue, setCatalogue] = useState(null)

  useEffect(() => {
    loadCatalogue().then(setCatalogue, () => {})
  }, [])

  const accepted = rows.filter((r) => r.overlaySource === 'submission')
  const unstored = accepted.filter((r) => !r.packingId).map((r) => r.n)
  const newer = catalogue
    ? rows.filter((r) => {
        if (r.overlaySource === 'submission') return false
        const e = catalogue.byN.get(r.n)
        return e && r.overlaySource !== 'sandbox' && e.radius !== r.radius
      }).length
    : 0

  async function run(task) {
    setBusy(true)
    setStatus(null)
    try {
      setStatus(await task())
    } catch (err) {
      setStatus({ error: true, text: `Download failed. ${err.message}` })
    } finally {
      setBusy(false)
    }
  }

  function one(e) {
    e.preventDefault()
    const n = /^\d+$/.test(value.trim()) ? Number(value.trim()) : NaN
    const row = rows.find((r) => r.n === n)
    if (!row) {
      setStatus({ error: true, text: `Enter an N that appears in the results table.` })
      return
    }
    run(async () => {
      const p = await getPacking(row, { loadPacking })
      if (p.missing) {
        return { error: true, text: `No coordinates are stored for N = ${n}, so there is nothing to download.` }
      }
      saveFile([p.text], packingName(n), TEXT)
      let text = `Downloaded ${packingName(n)}${p.source === 'accepted' ? ' (accepted submission)' : ''}.`
      if (p.source === 'catalogue' && p.radius !== row.radius) {
        text += ` This file has radius ${formatMetric(p.radius)}; the table shows ${formatMetric(row.radius)}.`
      }
      return { text }
    })
  }

  function all() {
    run(async () => {
      setStatus({ text: 'Preparing archive…' })
      const a = await getArchive(rows.filter((r) => !r.gap || r.overlaySource === 'submission'), {
        loadPacking,
        onProgress: (f) => setStatus({ text: `Preparing archive… ${Math.round(f * 100)}%` }),
      })
      saveFile(a.parts, 'cci_packings.7z', 'application/x-7z-compressed')
      let text = `Downloaded cci_packings.7z with ${a.count} packings.`
      if (a.missing.length) text += ` Left out because no coordinates are stored: N = ${a.missing.join(', ')}.`
      return { text }
    })
  }

  function table() {
    saveFile([tableToText(rows, references)], 'cci_table.txt', TEXT)
    setStatus({ text: `Downloaded cci_table.txt with ${rows.length} rows.` })
  }

  return (
    <>
      <p>
        Downloads cover the full catalogue in the results table
        {accepted.length ? `, including ${accepted.length} accepted submission${accepted.length === 1 ? '' : 's'}` : ', including any accepted submissions'}.
        Each packing is a <code>cciN.txt</code> file with the authors and one aligned <code>index x y radius</code> line per circle.
      </p>
      <div className="download-grid">
        <form className="download-card" onSubmit={one}>
          <h3>One packing</h3>
          <p>Coordinates for a single N.</p>
          <label className="field">
            <span>N</span>
            <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. 91" inputMode="numeric" />
          </label>
          <button type="submit" className="btn btn-primary" disabled={busy}>Download packing (.txt)</button>
        </form>
        <div className="download-card">
          <h3>All packings</h3>
          <p>One <code>cciN.txt</code> file per N in a single archive (49.50 MB).</p>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={all}>Download .7z</button>
        </div>
        <div className="download-card">
          <h3>Table as text</h3>
          <p>All {rows.length} rows and columns of the results table in aligned columns.</p>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={table}>Download table (.txt)</button>
        </div>
      </div>
      <p className={`download-status${status?.error ? ' is-error' : ''}`} role="status">{status?.text}</p>
      {unstored.length ? (
        <p className="hint">
          No coordinates were kept for accepted submissions N = {unstored.join(', ')}. They appear in the table
          download but have no packing file.
        </p>
      ) : null}
      {newer ? (
        <p className="hint">
          Packing coordinates come from the {catalogue.sourceDate} source release. For {newer} values of N that
          release has a different packing from the Results radius, and the packing file keeps the
          radius and authors that belong to its coordinates. Radius and author fields in the Results table
          were not refreshed with the 2026-12-31 distances.
        </p>
      ) : null}
    </>
  )
}
