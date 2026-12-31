import { authorParts } from '../lib/cciDownloads.js'

export default function AuthorCell({ authors, reference, refIds = [], references = [] }) {
  const { ref, label, cite } = authorParts({ authors, reference, refIds }, references)

  if (!label && !cite) return <span className="muted">—</span>

  return (
    <span className="author-cell" title={ref?.text || label || cite || ''}>
      <span className="author-cell__name">{label || '—'}</span>
      {cite ? <>{' '}<span className="author-cell__cite">{cite}</span></> : null}
    </span>
  )
}
