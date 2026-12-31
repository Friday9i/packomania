// Groups the catalogue into N ranges of about 500. Consecutive groups share
// their boundary N, so a transition value such as 1000 appears in both
// 500–1000 and 1000–1500. Source galleries cover 12 values each, so a range
// links to the gallery holding its first N, or to that N's own picture page
// where the source has no gallery.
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
        label: `${from}–${to}`,
        href: gallery ? gallery.href : row.picture,
        target: gallery ? `Gallery ${gallery.from}–${gallery.to}` : `Picture N = ${row.n}`,
      })
    }
    if (to >= lastTo) break
  }
  return groups
}

// Jump and search land on a boundary N by choosing the first group that
// contains it, unless the current group already does.
export function rangeForN(ranges, n, current = null) {
  if (current && n >= current.from && n <= current.to) return current
  return ranges.find((range) => n >= range.from && n <= range.to) ?? null
}
