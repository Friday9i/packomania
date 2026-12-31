import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteNav from '../components/SiteNav.jsx'
import AuthorCell from '../components/AuthorCell.jsx'
import { mergeRowsWithOverlay } from '../data/recordsStore.js'
import CciDownloads from '../components/CciDownloads.jsx'
import { displayAuthor20261231, displayedDistanceTriple, firstBestDistanceIndex, formatSymmetry } from '../lib/cciDownloads.js'
import { fillResultsRows } from '../lib/cciResultsRows.js'
import { formatMetric } from '../lib/precision.js'
import { groupOverview, rangeForN } from '../lib/overviewRanges.js'
import './CciPage.css'
import './AuthPages.css'

const SAMPLE_NS = [7, 19, 37, 61, 91]
const OTHER_GRAPHS = [
  { title: 'Circles in a square', href: 'https://www.packomania.com/csq/csq.html', img: 'https://www.packomania.com/csq.gif' },
  { title: 'Circles in an isosceles right triangle', href: 'https://www.packomania.com/crt/crt.html', img: 'https://www.packomania.com/crt.gif' },
  { title: 'Circles in a semicircle', href: 'https://www.packomania.com/csc/csc.html', img: 'https://www.packomania.com/csc.gif' },
  { title: 'Circles in a circular quadrant', href: 'https://www.packomania.com/ccq/ccq.html', img: 'https://www.packomania.com/ccq.gif' },
]

export default function CciPage() {
  const [cci, setCci] = useState(null)
  const [query, setQuery] = useState('')
  const [jump, setJump] = useState('')
  const [rangeFilter, setRangeFilter] = useState(null)
  const [provenOnly, setProvenOnly] = useState(false)
  const [cantrellOnly, setCantrellOnly] = useState(false)
  const highlightRef = useRef(null)
  const tableWrapRef = useRef(null)
  const [highlightN, setHighlightN] = useState(null)

  useEffect(() => {
    let cancelled = false
    import('../data/cci.json').then((mod) => {
      if (!cancelled) {
        const data = mod.default
        const rows = fillResultsRows(mergeRowsWithOverlay(data.rows))
        setCci({ ...data, rows, ranges: groupOverview(rows, data.overview) })
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const rows = cci?.rows ?? []
  const references = cci?.references ?? []

  const filtered = useMemo(() => {
    let list = rows
    if (rangeFilter) list = list.filter((r) => r.n >= rangeFilter.rowFrom && r.n <= rangeFilter.rowTo)
    if (provenOnly) list = list.filter((r) => r.proven)
    if (cantrellOnly) list = list.filter((r) => r.cantrellViolated)
    const q = query.trim()
    if (q) {
      if (/^\d+$/.test(q)) {
        const n = Number(q)
        list = list.filter((r) => String(r.n).startsWith(String(n)) || r.n === n)
      } else {
        const lower = q.toLowerCase()
        list = list.filter(
          (r) =>
            (r.authors && r.authors.toLowerCase().includes(lower)) ||
            (r.reference && r.reference.toLowerCase().includes(lower)) ||
            (r.symmetry && r.symmetry.toLowerCase().includes(lower)),
        )
      }
    }
    return list
  }, [rows, query, rangeFilter, provenOnly, cantrellOnly])

  useLayoutEffect(() => {
    if (highlightN == null && tableWrapRef.current) tableWrapRef.current.scrollTop = 0
  }, [rangeFilter, highlightN])

  useEffect(() => {
    if (highlightN != null && highlightRef.current) {
      highlightRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, [highlightN, filtered])

  useEffect(() => {
    const wrap = tableWrapRef.current
    if (!wrap) return undefined
    const onWheel = (event) => {
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? wrap.clientHeight : 1
      wrap.scrollTop += event.deltaY * unit
      wrap.scrollLeft += event.deltaX * unit
    }
    wrap.addEventListener('wheel', onWheel, { passive: false })
    return () => wrap.removeEventListener('wheel', onWheel)
  }, [cci])

  function goToN(n) {
    const visible = filtered.some((r) => r.n === n)
    if (!visible) {
      const nextRange = rangeForN(cci.ranges, n, rangeFilter)
      setQuery('')
      setRangeFilter(nextRange)
      setProvenOnly(false)
      setCantrellOnly(false)
      if (rows.some((r) => r.n === n)) setHighlightN(n)
      else setQuery(String(n))
      return
    }
    setHighlightN(n)
  }

  function onJump(e) {
    e.preventDefault()
    const n = Number(jump)
    if (!Number.isFinite(n) || n < 1) return
    goToN(n)
  }

  if (!cci) {
    return (
      <>
        <SiteNav active="cci" />
        <p className="cci-loading">Loading packing catalogue…</p>
      </>
    )
  }

  return (
    <>
      <SiteNav active="cci" />
      <header className="cci-hero">
        <div className="cci-hero__copy">
          <p className="cci-kicker">
            <Link to="/">Packman</Link> / Circles in a circle
          </p>
          <h1>{cci.title}</h1>
          <p className="cci-lede">
            Results through <strong>N = 5023</strong>. Distances are as of 2026-12-31.
            The Packo reference distances are as of 2026-11-30.
          </p>
        </div>
        <div className="cci-samples" aria-label="Sample packings">
          {SAMPLE_NS.map((n) => (
            <a
              key={n}
              className="cci-sample"
              href={`https://www.packomania.com/cci/cci${n}.html`}
              target="_blank"
              rel="noreferrer"
              title={`N = ${n}`}
            >
              <img src={`https://www.packomania.com/cci/pic/cci${n}.gif`} alt={`Packing for N = ${n}`} />
            </a>
          ))}
        </div>
        <p className="cci-other-graphs">
          Other configuration graphs:{' '}
          {OTHER_GRAPHS.map((graph, index) => (
            <span key={graph.href}>
              {index ? ', ' : ''}
              <a href={graph.href} target="_blank" rel="noreferrer">{graph.title}</a>
            </span>
          ))}
          .
        </p>
      </header>

      <nav className="cci-toc" aria-label="On this page">
        <a href="#download">Download</a>
        <a href="#results">Results</a>
        <a href="#history">History</a>
        <a href="#references">References</a>
      </nav>

      <main className="cci-main">
        <section id="download" className="cci-block">
          <h2>Download</h2>
          <CciDownloads rows={rows} references={references} />
        </section>

        <section id="results" className="cci-block">
          <h2>Results</h2>
          <p>
            One configuration per N is shown. <strong>Proven</strong> optima use a bold radius.
            Orange ratio cells mark violations of Cantrell’s conjectured upper bound.
          </p>
          <div className="range-columns">
            {[cci.ranges.slice(0, 5), cci.ranges.slice(5)].map((column, columnIndex) => (
              <table key={columnIndex} className="range-table">
                <thead>
                  <tr><th>Results</th><th>Gallery</th></tr>
                </thead>
                <tbody>
                  {column.map((r) => (
                    <tr key={r.label} className={rangeFilter?.label === r.label ? 'is-active' : undefined}>
                      <td>
                        <button
                          type="button"
                          className={`range-chip${rangeFilter?.label === r.label ? ' is-active' : ''}`}
                          aria-pressed={rangeFilter?.label === r.label}
                          onClick={() => {
                            setHighlightN(null)
                            setRangeFilter((prev) =>
                              prev?.label === r.label ? null : { rowFrom: r.rowFrom, rowTo: r.rowTo, label: r.label },
                            )
                          }}
                        >
                          {r.label}
                        </button>
                      </td>
                      <td>
                        <Link to={`/cci/gallery/${r.from}`}>Gallery</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          </div>
          <p className="hint">
            {rangeFilter ? (
              <>
                Active: <strong>{rangeFilter.label}</strong>.{' '}
                <button type="button" className="linkish" onClick={() => { setHighlightN(null); setRangeFilter(null) }}>Clear</button>
              </>
            ) : null}
          </p>
          <details className="legend">
            <summary>Column legend</summary>
            <dl>
              {cci.legend.map((item) => (
                <div key={item.key}>
                  <dt>{item.key}</dt>
                  <dd>{item.text}</dd>
                </div>
              ))}
              <div>
                <dt>author</dt>
                <dd>Resolved from the References section (citation index → credited researcher).</dd>
              </div>
            </dl>
          </details>

          <div className="table-toolbar">
            <label className="field">
              <span>Search N / author / ref</span>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. 91, author, [31]" />
            </label>
            <form className="field jump-form" onSubmit={onJump}>
              <span>Jump to N</span>
              <div className="jump-row">
                <input value={jump} onChange={(e) => setJump(e.target.value)} placeholder="1–5023" inputMode="numeric" />
                <button type="submit" className="btn btn-primary">Go</button>
              </div>
            </form>
            <label className="check">
              <input type="checkbox" checked={provenOnly} onChange={(e) => setProvenOnly(e.target.checked)} />
              Proven only
            </label>
            <label className="check">
              <input type="checkbox" checked={cantrellOnly} onChange={(e) => setCantrellOnly(e.target.checked)} />
              Cantrell violations
            </label>
          </div>

          <p className="table-meta">
            Showing {filtered.length} row{filtered.length === 1 ? '' : 's'}
            {filtered.length !== rows.length ? ` (filtered from ${rows.length})` : ''}.
          </p>

          <div className="table-wrap" ref={tableWrapRef}>
            <table className="results-table">
              <thead>
                <tr>
                  <th>N</th><th>radius</th><th>dist-Packo-261130</th><th>dist-best_261215</th><th>dist-best_261231</th><th>ratio</th><th>density</th>
                  <th>contacts</th><th>loose</th><th>boundary</th><th>core</th>
                  <th>symmetry</th><th>Author/ref Packo</th><th>Author 2026-12-31</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const distances = displayedDistanceTriple(r)
                  const bestDistance = firstBestDistanceIndex(distances)
                  return (
                  <tr
                    key={r.n}
                    ref={highlightN === r.n ? highlightRef : null}
                    className={highlightN === r.n ? 'is-highlight' : undefined}
                    style={r.nBg ? { '--n-bg': r.nBg } : undefined}
                  >
                    <td className="col-n" data-has-bg={r.nBg ? '1' : undefined}>
                      {r.picture ? <a href={r.picture} target="_blank" rel="noreferrer">{r.n}</a> : r.n}
                    </td>
                    <td className={r.proven ? 'is-proven' : undefined}>{formatMetric(r.radius) ?? '—'}</td>
                    <td className={bestDistance === 0 ? 'is-best-distance' : undefined}>{distances[0]}</td>
                    <td className={bestDistance === 1 ? 'is-best-distance' : undefined}>{distances[1]}</td>
                    <td className={bestDistance === 2 ? 'is-best-distance' : undefined}>{distances[2]}</td>
                    <td className={r.cantrellViolated ? 'is-cantrell' : undefined}>{r.ratio ?? '—'}</td>
                    <td>{formatMetric(r.density) ?? '—'}</td>
                    <td>{r.contacts ?? '—'}</td>
                    <td>{r.loose ?? '—'}</td>
                    <td>{r.boundary ?? '—'}</td>
                    <td>{r.core ?? '—'}</td>
                    <td className="col-sym"><em>{formatSymmetry(r.symmetry)}</em></td>
                    <td className="col-author">
                      <AuthorCell authors={r.authors} reference={r.reference} refIds={r.refIds} references={references} />
                    </td>
                    <td className="col-author">{displayAuthor20261231(r, references)}</td>
                  </tr>
                  )
                })}
                {!filtered.length ? (
                  <tr><td colSpan={15} className="empty">No rows match the current filters.</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <section id="history" className="cci-block">
          <h2>History of updates</h2>
          <p>Recent catalogue highlights:</p>
          {cci.history?.length ? (
            <ul className="history-list">
              {cci.history.slice(0, 8).map((h) => (
                <li key={h.date + h.text.slice(0, 12)}>
                  <strong>{h.date}:</strong> {h.text}
                </li>
              ))}
            </ul>
          ) : null}
          <p>
            <a href="https://www.packomania.com/cci/cci.html#Updates" target="_blank" rel="noreferrer">
              Full update history
            </a>
          </p>
        </section>

        <section id="references" className="cci-block">
          <h2>References</h2>
          <ol className="ref-list">
            {cci.references.map((ref) => (
              <li key={ref.id}>
                <span className="ref-id">[{ref.id}]</span> {ref.authors || ref.text}
              </li>
            ))}
          </ol>
          <p>
            <a href="https://www.packomania.com/cci/cci.html#References" target="_blank" rel="noreferrer">
              Full reference list
            </a>
          </p>
        </section>
      </main>
    </>
  )
}
