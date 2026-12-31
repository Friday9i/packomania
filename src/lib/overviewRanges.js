// Groups the catalogue into labeled N ranges of about 500. Button labels keep
// the 1–500, 500–1000, … bounds. The rows shown for a label use a wider
// overlapping span: 1–500 shows N=2–505, 500–1000 shows N=495–1005, and
// later labels continue that pattern. Source galleries cover 12 values each,
// so a range links to the gallery holding its labeled start, or to that N's
// own picture page where the source has no gallery.
export function groupOverview(rows, galleries, size = 500) {
  if (!rows.length) return []
  const ns = rows.map((row) => row.n)
  const minN = Math.min(...ns)
  const maxN = Math.max(...ns)
  const firstFrom = Math.floor((minN - 1) / size) * size + 1
  const lastTo = Math.floor((maxN - 1) / size) * size + size
  const groups = []

  for (let index = 0; ; index += 1) {
    const from = index === 0 ? firstFrom : index * size
    const to = index === 0 ? Math.min(firstFrom + size - 1, lastTo) : Math.min((index + 1) * size, lastTo)
    const row = rows.find((item) => item.n >= from && item.n <= to)
    if (row) {
      const gallery = galleries.find((g) => row.n >= g.from && row.n <= g.to)
      groups.push({
        from,
        to,
        rowFrom: index === 0 ? from + 1 : from - 5,
        rowTo: to + 5,
        label: `${from}–${to}`,
        href: gallery ? gallery.href : row.picture,
        target: gallery ? `Gallery ${gallery.from}–${gallery.to}` : `Picture N = ${row.n}`,
      })
    }
    if (to >= lastTo) break
  }
  return groups
}

function rangeContains(range, n) {
  const from = range.rowFrom ?? range.from
  const to = range.rowTo ?? range.to
  return n >= from && n <= to
}

// Jump to N stays in the current range when that range already contains N;
// otherwise it opens the first range that contains it.
export function rangeForN(ranges, n, current = null) {
  if (current && rangeContains(current, n)) return current
  return ranges.find((range) => rangeContains(range, n)) ?? null
}
