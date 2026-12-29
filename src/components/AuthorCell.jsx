import { authorParts } from '../lib/cciDownloads.js'

export default function AuthorCell({ authors, reference, refIds = [], references = [] }) {
  const { ref, label, cite } = authorParts({ authors, reference, refIds }, references)

  if (!label && !cite) return <span className="muted">—</span>

  return (
    <span className="author-cell" title={ref?.text || label || cite || ''}>
      {ref?.image ? (
        <img className="author-cell__img" src={ref.image} alt={label || cite || ''} />
      ) : (
        <span className="author-cell__name">{label || '—'}</span>
      )}
      {ref?.image && label ? <span className="sr-only">{label}</span> : null}
      {cite ? <span className="author-cell__cite">{cite}</span> : null}
    </span>
  )
}
