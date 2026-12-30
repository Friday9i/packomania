// Display and export precision, in digits after the decimal point.
// Values are truncated toward zero. Stored values and submission
// comparisons keep full precision.
export const METRIC_DECIMALS = 13
export const COORD_DECIMALS = 16

const DECIMAL = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/

// Works on the decimal digits, so binary floating-point error cannot shift the result.
export function truncateDecimals(value, places) {
  if (value == null || value === '') return value
  const m = String(value).trim().match(DECIMAL)
  if (!m || !(m[2] || m[3])) return String(value)
  let digits = m[2] + (m[3] || '')
  let point = m[2].length + Number(m[4] || 0)
  if (point < 0) {
    digits = '0'.repeat(-point) + digits
    point = 0
  }
  digits = digits.padEnd(point + places, '0')
  const int = digits.slice(0, point).replace(/^0+/, '') || '0'
  const out = `${int}.${digits.slice(point, point + places)}`
  return m[1] === '-' && /[1-9]/.test(out) ? `-${out}` : out
}

export const formatMetric = (v) => truncateDecimals(v, METRIC_DECIMALS)
export const formatCoord = (v) => truncateDecimals(v, COORD_DECIMALS)

// Reads the stored layout (radius, author, "x y") and writes aligned
// "index x y radius" columns. parsePckText reads this layout back.
export function formatPacking(text, n) {
  const [radiusLine, author, ...coords] = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
  const radius = formatMetric(radiusLine).padStart(15)
  const iw = Math.max(4, String(coords.length).length)
  const row = (i, x, y, r) => `${String(i).padStart(iw)}  ${x.padStart(19)}  ${y.padStart(19)}  ${r.padStart(15)}`
  const head = row('#', 'x-coord', 'y-coord', 'radius')
  const lines = [
    '#',
    `# coordinates of cci${n ?? coords.length}`,
    `# author: ${author}`,
    '#',
    `#${head.slice(1)}`,
    `# ${'-'.repeat(head.length - 2)}`,
  ]
  coords.forEach((l, i) => {
    const [x, y] = l.split(/[\s,]+/).filter(Boolean)
    lines.push(row(i + 1, formatCoord(x), formatCoord(y), radius))
  })
  return lines.join('\n') + '\n'
}
