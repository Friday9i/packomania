import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import SiteNav from '../components/SiteNav.jsx'
import AuthorCell from '../components/AuthorCell.jsx'
import { mergeRowsWithOverlay } from '../data/recordsStore.js'
import './CciPage.css'
import './AuthPages.css'

const PAGE_SIZE = 50
const SAMPLE_NS = [7, 19, 37, 61, 91]

function formatSymmetry(sym) {
  return sym || 'C₁'
}

export default function CciPage() {
  const [cci, setCci] = useState(null)
  const [query, setQuery] = useState('')
  const [jump, setJump] = useState('')
  const [page, setPage] = useState(0)
  const [rangeFilter, setRangeFilter] = useState(null)
  const [provenOnly, setProvenOnly] = useState(false)
  const [cantrellOnly, setCantrellOnly] = useState(false)
  const highlightRef = useRef(null)
  const [highlightN, setHighlightN] = useState(null)

  useEffect(() => {
    let cancelled = false
    import('../data/cci.json').then((mod) => {
      if (!cancelled) {
        const data = mod.default
        setCci({ ...data, rows: mergeRowsWithOverlay(data.rows) })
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
    if (rangeFilter) list = list.filter((r) => r.n >= rangeFilter.from && r.n <= rangeFilter.to)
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

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const pageRows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  useEffect(() => {
    setPage(0)
  }, [query, rangeFilter, provenOnly, cantrellOnly])

  useEffect(() => {
    if (highlightN != null && highlightRef.current) {
      highlightRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, [highlightN, safePage])

  function goToN(n) {
    const idx = filtered.findIndex((r) => r.n === n)
    if (idx < 0) {
      setQuery(String(n))
      setRangeFilter(null)
      setProvenOnly(false)
      setCantrellOnly(false)
      const fullIdx = rows.findIndex((r) => r.n === n)
      if (fullIdx >= 0) {
        setPage(Math.floor(fullIdx / PAGE_SIZE))
        setHighlightN(n)
      }
      return
    }
    setPage(Math.floor(idx / PAGE_SIZE))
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
            <Link to="/">Packomania</Link> / Circles in a circle
          </p>
          <h1>{cci.title}</h1>
          <p className="cci-lede">
            Complete catalogue through <strong>N = {cci.completeUpTo}</strong>, with additional
            researched values beyond. Last update <time>{cci.lastUpdate}</time>.
          </p>
          <div className="cci-hero__cta">
            <a className="btn btn-primary" href="#results">Open results table</a>
            <a className="btn btn-ghost" href="#download">Downloads</a>
          </div>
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
              <span>N = {n}</span>
            </a>
          ))}
        </div>
      </header>

      <nav className="cci-toc" aria-label="On this page">
        <a href="#overview">Overview</a>
        <a href="#download">Download</a>
        <a href="#results">Results</a>
        <a href="#applications">Applications</a>
        <a href="#history">History</a>
        <a href="#references">References</a>
      </nav>

      <main className="cci-main">
        <section id="overview" className="cci-block">
          <h2>Overview</h2>
          <p>Jump to picture galleries by N range (opens original Packomania pages).</p>
          <div className="range-grid">
            {cci.overview.map((r) => (
              <button
                key={r.label}
                type="button"
                className={`range-chip${rangeFilter?.label === r.label ? ' is-active' : ''}`}
                onClick={() => {
                  setRangeFilter((prev) =>
                    prev?.label === r.label ? null : { from: r.from, to: r.to, label: r.label },
                  )
                  document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' })
                }}
              >
                {r.label}
              </button>
            ))}
          </div>
          <p className="hint">
            Click a range to filter the table.
            {rangeFilter ? (
              <>
                {' '}Active: <strong>{rangeFilter.label}</strong>.{' '}
                <button type="button" className="linkish" onClick={() => setRangeFilter(null)}>Clear</button>
              </>
            ) : null}
          </p>
        </section>

        <section id="download" className="cci-block">
          <h2>Download</h2>
          <p>ASCII coordinates, PDFs, contact graphs, and TSP tours — hosted on the original site.</p>
          <ul className="download-list">
            {cci.downloads.map((d) => (
              <li key={d.url}>
                <a href={d.url} target="_blank" rel="noreferrer">{d.label}</a>
              </li>
            ))}
          </ul>
        </section>

        <section id="results" className="cci-block">
          <h2>Results</h2>
          <p>
            One configuration per N is shown. <strong>Proven</strong> optima use a bold radius.
            Orange ratio cells mark violations of Cantrell’s conjectured upper bound.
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
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. 91, Specht, [31]" />
            </label>
            <form className="field jump-form" onSubmit={onJump}>
              <span>Jump to N</span>
              <div className="jump-row">
                <input value={jump} onChange={(e) => setJump(e.target.value)} placeholder="1–2600+" inputMode="numeric" />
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
            Showing {pageRows.length ? safePage * PAGE_SIZE + 1 : 0}–
            {Math.min((safePage + 1) * PAGE_SIZE, filtered.length)} of {filtered.length} rows
            {filtered.length !== rows.length ? ` (filtered from ${rows.length})` : ''}.
          </p>

          <div className="table-wrap">
            <table className="results-table">
              <thead>
                <tr>
                  <th>N</th><th>radius</th><th>distance</th><th>ratio</th><th>density</th>
                  <th>contacts</th><th>loose</th><th>boundary</th><th>core</th>
                  <th>symmetry</th><th>Author / reference</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((r) => (
                  <tr
                    key={r.n}
                    ref={highlightN === r.n ? highlightRef : null}
                    className={highlightN === r.n ? 'is-highlight' : undefined}
                    style={r.nBg ? { '--n-bg': r.nBg } : undefined}
                  >
                    <td className="col-n" data-has-bg={r.nBg ? '1' : undefined}>
                      <a href={r.picture} target="_blank" rel="noreferrer">{r.n}</a>
                    </td>
                    <td className={r.proven ? 'is-proven' : undefined}>{r.radius ?? '—'}</td>
                    <td>{r.distance ?? '—'}</td>
                    <td className={r.cantrellViolated ? 'is-cantrell' : undefined}>{r.ratio ?? '—'}</td>
                    <td>{r.density ?? '—'}</td>
                    <td>{r.contacts ?? '—'}</td>
                    <td>{r.loose ?? '—'}</td>
                    <td>{r.boundary ?? '—'}</td>
                    <td>{r.core ?? '—'}</td>
                    <td className="col-sym"><em>{formatSymmetry(r.symmetry)}</em></td>
                    <td className="col-author">
                      <AuthorCell authors={r.authors} reference={r.reference} refIds={r.refIds} references={references} />
                    </td>
                  </tr>
                ))}
                {!pageRows.length ? (
                  <tr><td colSpan={12} className="empty">No rows match the current filters.</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <div className="pager">
            <button type="button" className="btn btn-ghost" disabled={safePage <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>Previous</button>
            <span>Page {safePage + 1} / {pageCount}</span>
            <button type="button" className="btn btn-ghost" disabled={safePage >= pageCount - 1} onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}>Next</button>
          </div>
        </section>

        <section id="applications" className="cci-block">
          <h2>Applications</h2>
          <p>Cutting equal circles from a circular plate? Use the original calculation form:</p>
          <p>
            <a className="btn btn-primary" href="https://www.packomania.com/cci/cci.html#Applications" target="_blank" rel="noreferrer">
              Open calculation form on packomania.com
            </a>
          </p>
        </section>

        <section id="history" className="cci-block">
          <h2>History of updates</h2>
          <p>Results come from an ongoing search. Recent highlights:</p>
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
              Full update history on packomania.com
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
              Full reference list on packomania.com
            </a>
          </p>
        </section>
      </main>
    </>
  )
}
