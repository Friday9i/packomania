// Groups the catalogue into fixed N ranges. Source galleries cover 12 values
// each, so a range links to the gallery holding its first N, or to that N's
// own picture page where the source has no gallery.
export function groupOverview(rows, galleries, size = 500) {
  const groups = new Map()
  for (const row of rows) {
    const from = Math.floor((row.n - 1) / size) * size + 1
    if (groups.has(from)) continue
    const to = from + size - 1
    const gallery = galleries.find((g) => row.n >= g.from && row.n <= g.to)
    groups.set(from, {
      from,
      to,
      label: `${from}–${to}`,
      href: gallery ? gallery.href : row.picture,
      target: gallery ? `Gallery ${gallery.from}–${gallery.to}` : `Picture N = ${row.n}`,
    })
  }
  return [...groups.values()]
}
