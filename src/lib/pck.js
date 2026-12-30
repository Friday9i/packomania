/** Packman .pck parse + validate for equal circles in a unit circle. */

const OVERLAP_TOL = 1e-11
const BOUNDARY_TOL = 1e-11

// .txt is the normal extension; .pck is still accepted for older files.
export function isPackingFile(name) {
  return /\.(txt|pck)$/i.test(name)
}

export function parsePckText(text, filename = 'upload.txt') {
  if (/^n\tradius\tdistance\t/.test(String(text).trimStart())) {
    return { ok: false, error: 'This is the summary table. Upload a packing file with the coordinates for one N.' }
  }

  const lines = String(text)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'))

  if (lines.length < 3) {
    return { ok: false, error: 'File too short: need radius, author, and coordinates.' }
  }

  const radius = Number(lines[0])
  if (!Number.isFinite(radius) || radius <= 0 || radius > 1) {
    return { ok: false, error: `Invalid radius on line 1: “${lines[0]}”.` }
  }

  const author = lines[1]
  if (!author || /^[\d.+-eE\s]+$/.test(author)) {
    return { ok: false, error: 'Line 2 must be author name(s), not coordinates.' }
  }

  const points = []
  for (let i = 2; i < lines.length; i++) {
    const parts = lines[i].split(/[\s,]+/).filter(Boolean)
    if (parts.length < 2) {
      return { ok: false, error: `Bad coordinate line ${i + 1}: “${lines[i]}”.` }
    }
    const x = Number(parts[0])
    const y = Number(parts[1])
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return { ok: false, error: `Non-numeric coordinates on line ${i + 1}.` }
    }
    points.push({ x, y })
  }

  const nFromName = guessNFromFilename(filename)
  return {
    ok: true,
    packing: { radius, author, points, n: points.length, filename, nFromName },
  }
}

export function guessNFromFilename(filename) {
  const base = String(filename).split(/[/\\]/).pop() || ''
  const m = base.match(/cci(\d+)/i)
  return m ? Number(m[1]) : null
}

export function validateEqualCirclesInCircle(packing) {
  const { radius: r, points } = packing
  const n = points.length
  if (n < 1) return { ok: false, error: 'No circle centers found.' }

  for (let i = 0; i < n; i++) {
    const { x, y } = points[i]
    const dist = Math.hypot(x, y)
    if (dist + r > 1 + BOUNDARY_TOL) {
      return {
        ok: false,
        error: `Circle ${i + 1} exits the unit container (|c|+r=${(dist + r).toFixed(12)} > 1).`,
      }
    }
  }

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y)
      if (d + OVERLAP_TOL < 2 * r) {
        return {
          ok: false,
          error: `Circles ${i + 1} and ${j + 1} overlap (distance ${d.toFixed(12)} < ${(2 * r).toFixed(12)}).`,
        }
      }
    }
  }

  const density = n * r * r
  return { ok: true, n, radius: r, density }
}

export function judgeAgainstRecord(packing, validation, currentBest) {
  if (!validation.ok) {
    return { status: 'rejected', reason: validation.error, metric: null, delta: null }
  }

  const submitted = validation.radius
  if (!currentBest || currentBest.radius == null) {
    return {
      status: 'accepted',
      reason: 'No prior record for this N — first entry.',
      metric: { radius: submitted, density: validation.density },
      delta: null,
      previous: null,
    }
  }

  const prev = Number(currentBest.radius)
  const delta = submitted - prev
  if (submitted > prev + 1e-15) {
    return {
      status: 'accepted',
      reason: `Improves radius by ${delta.toExponential(4)} (was ${prev}).`,
      metric: { radius: submitted, density: validation.density },
      delta,
      previous: prev,
    }
  }

  return {
    status: 'rejected',
    reason:
      Math.abs(delta) <= 1e-15
        ? `Not better than current record (radius ${prev}).`
        : `Worse than current record by ${(-delta).toExponential(4)} (record ${prev}).`,
    metric: { radius: submitted, density: validation.density },
    delta,
    previous: prev,
  }
}
