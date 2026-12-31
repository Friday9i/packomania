import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SiteNav from '../components/SiteNav.jsx'
import { mergeRowsWithOverlay } from '../data/recordsStore.js'
import { fillResultsRows } from '../lib/cciResultsRows.js'
import { galleryGroupsForRange, groupOverview } from '../lib/overviewRanges.js'
import './CciPage.css'
import './AuthPages.css'

export default function CciGalleryPage() {
  const { from } = useParams()
  const [state, setState] = useState(null)

  useEffect(() => {
    let cancelled = false
    import('../data/cci.json').then((mod) => {
      if (cancelled) return
      const data = mod.default
      const rows = mergeRowsWithOverlay(fillResultsRows(data.rows))
      const ranges = groupOverview(rows, data.overview)
      const range = ranges.find((item) => String(item.from) === String(from)) ?? null
      setState({
        range,
        groups: range ? galleryGroupsForRange(range, data.overview, rows) : [],
      })
    })
    return () => {
      cancelled = true
    }
  }, [from])

  if (!state) {
    return (
      <>
        <SiteNav active="cci" />
        <p className="cci-loading">Loading packing catalogue…</p>
      </>
    )
  }

  if (!state.range) {
    return (
      <>
        <SiteNav active="cci" />
        <main className="cci-main">
          <section className="cci-block">
            <h1>Gallery</h1>
            <p>No Results range matches this gallery.</p>
            <p><Link to="/cci">Back to Results</Link></p>
          </section>
        </main>
      </>
    )
  }

  const { range, groups } = state
  return (
    <>
      <SiteNav active="cci" />
      <main className="cci-main">
        <section className="cci-block">
          <p className="cci-kicker">
            <Link to="/cci">Circles in a circle</Link> / Gallery
          </p>
          <h1>Gallery {range.label}</h1>
          <p>
            Packo groups for Results N = {range.rowFrom} through {range.rowTo}.
            Each group opens the matching packomania.com gallery or picture page.
          </p>
          {groups.length ? (
            <ul className="gallery-list">
              {groups.map((group) => (
                <li key={group.key}>
                  <a href={group.href} target="_blank" rel="noreferrer">
                    {group.kind === 'gallery' ? `Gallery ${group.label}` : group.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>No Packo gallery or picture page is stored for this range.</p>
          )}
          <p><Link to="/cci">Back to Results</Link></p>
        </section>
      </main>
    </>
  )
}
