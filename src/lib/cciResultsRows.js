// Results lists every integer N through 5000. Catalogue rows stay as they
// are. A missing N keeps only its number; the other catalogue fields are NA.
export const RESULTS_MAX_N = 5000
export const NA = 'NA'

export function gapResultRow(n) {
  return {
    n,
    radius: NA,
    distance: NA,
    ratio: NA,
    density: NA,
    contacts: NA,
    loose: NA,
    boundary: NA,
    core: NA,
    symmetry: NA,
    reference: null,
    authors: NA,
    proven: false,
    nBg: null,
    cantrellViolated: false,
    picture: null,
    refIds: [],
    gap: true,
  }
}

export function fillResultsRows(rows, maxN = RESULTS_MAX_N) {
  const byN = new Map(rows.map((row) => [row.n, row]))
  const filled = []
  for (let n = 1; n <= maxN; n += 1) {
    filled.push(byN.get(n) ?? gapResultRow(n))
  }
  return filled
}
