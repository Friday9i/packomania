// Display and export precision, in significant digits. Stored values and
// submission comparisons keep full precision.
export const RADIUS_DIGITS = 16
export const DISTANCE_DIGITS = 13

function significant(value, digits) {
  if (value == null || value === '') return value
  const x = Number(value)
  if (!Number.isFinite(x) || x === 0) return String(value)
  const s = x.toPrecision(digits)
  if (!s.includes('e')) return s
  const exp = Number(s.split('e')[1])
  return exp < 0 ? x.toFixed(Math.min(100, digits - 1 - exp)) : s
}

export const formatRadius = (v) => significant(v, RADIUS_DIGITS)
export const formatDistance = (v) => significant(v, DISTANCE_DIGITS)

// Rewrites only the radius line of a packing file.
export function formatPackingRadius(text) {
  let done = false
  return text
    .split(/(\r?\n)/)
    .map((line) => {
      const t = line.trim()
      if (done || !t || t.startsWith('#')) return line
      done = true
      return formatRadius(t)
    })
    .join('')
}
