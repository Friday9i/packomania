// Groups the catalogue into labeled N ranges of about 500. Button labels keep
// the 1–500, 500–1000, … bounds through 5000. The rows shown for a label use
// a wider overlapping span: 1–500 shows N=2–505, 500–1000 shows N=495–1005,
// and later labels continue that pattern. The last labeled range continues
// through the final Results N.
// Source galleries cover 12 values each, so a range links to the gallery
// holding its labeled start, or to the first catalogue picture in that label
// where the source has no gallery.
export function groupOverview(rows, galleries, size = 500) {
  if (!rows.length) return []
  const ns = rows.map((row) => row.n)
  const minN = Math.min(...ns)
  const maxN = Math.max(...ns)
  const firstFrom = Math.floor((minN - 1) / size) * size + 1
  const lastTo = Math.min(Math.floor((maxN - 1) / size) * size + size, 5000)
  const groups = []

  for (let index = 0; ; index += 1) {
    const from = index === 0 ? firstFrom : index * size
    const to = index === 0 ? Math.min(firstFrom + size - 1, lastTo) : Math.min((index + 1) * size, lastTo)
    const pictured = rows.find((item) => item.n >= from && item.n <= to && item.picture)
    const gallery = galleries.find((g) => from >= g.from && from <= g.to)
      ?? (pictured ? galleries.find((g) => pictured.n >= g.from && pictured.n <= g.to) : null)
    groups.push({
      from,
      to,
      rowFrom: index === 0 ? from + 1 : from - 5,
      rowTo: to >= lastTo ? maxN : Math.min(to + 5, maxN),
      label: `${from}–${to >= lastTo ? maxN : to}`,
      href: gallery ? gallery.href : pictured?.picture ?? null,
      target: gallery
        ? `Gallery ${gallery.from}–${gallery.to}`
        : pictured
          ? `Picture N = ${pictured.n}`
          : null,
    })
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

// Packo gallery groups that overlap the rows shown for a range. N values
// outside those 12-wide galleries keep their catalogue picture page, if any.
export function galleryGroupsForRange(range, galleries, rows) {
  const from = range.rowFrom
  const to = range.rowTo
  const groups = galleries
    .filter((gallery) => gallery.to >= from && gallery.from <= to)
    .map((gallery) => ({
      key: gallery.href,
      label: gallery.label,
      href: gallery.href,
      kind: 'gallery',
    }))
  const covered = (n) => galleries.some((gallery) => n >= gallery.from && n <= gallery.to)
  for (const row of rows) {
    if (row.n < from || row.n > to || covered(row.n) || !row.picture) continue
    groups.push({
      key: row.picture,
      label: `N = ${row.n}`,
      href: row.picture,
      kind: 'picture',
    })
  }
  return groups
}
