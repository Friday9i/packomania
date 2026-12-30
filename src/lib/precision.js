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

// Packing layout: radius, author line, then "x y [extra...]" per circle.
export function formatPacking(text) {
  let seen = 0
  return text
    .split(/(\r?\n)/)
    .map((line) => {
      const t = line.trim()
      if (!t || t.startsWith('#')) return line
      seen++
      if (seen === 1) return formatMetric(t)
      if (seen === 2) return line
      const [x, y, ...rest] = t.split(/[\s,]+/).filter(Boolean)
      return [formatCoord(x), formatCoord(y), ...rest].join(' ')
    })
    .join('')
}
