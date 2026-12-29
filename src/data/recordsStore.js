const RECORDS_KEY = 'packomania.demo.records'
const SANDBOX_KEY = 'packomania.demo.sandbox'

export function loadRecordOverlay() {
  try {
    return JSON.parse(localStorage.getItem(RECORDS_KEY) || '{}')
  } catch {
    return {}
  }
}

export function saveRecordOverlay(overlay) {
  localStorage.setItem(RECORDS_KEY, JSON.stringify(overlay))
}

export function getBestForN(n, cciRows) {
  const overlay = loadRecordOverlay()
  const key = String(n)
  if (overlay[key]) return overlay[key]
  const row = cciRows?.find((r) => r.n === n)
  if (!row) return null
  return {
    n,
    radius: row.radius ? Number(row.radius) : null,
    density: row.density ? Number(row.density) : null,
    authors: row.authors || null,
    reference: row.reference || null,
    source: 'catalogue',
  }
}

export function applyAcceptedRecord(n, { radius, density, authors, packingId }) {
  const overlay = loadRecordOverlay()
  overlay[String(n)] = {
    n,
    radius,
    density,
    authors,
    reference: 'demo submission',
    source: 'submission',
    ...(packingId ? { packingId } : {}),
    updatedAt: new Date().toISOString(),
  }
  saveRecordOverlay(overlay)
  return overlay[String(n)]
}

export function enableBeatableSandbox(cciRows) {
  const row = cciRows.find((r) => r.n === 37)
  if (!row?.radius) throw new Error('N=37 missing from catalogue seed')
  const real = Number(row.radius)
  const weak = real * 0.995
  const overlay = loadRecordOverlay()
  overlay['37'] = {
    n: 37,
    radius: weak,
    density: 37 * weak * weak,
    authors: 'Demo sandbox (weakened)',
    reference: 'sandbox',
    source: 'sandbox',
    realRadius: real,
    updatedAt: new Date().toISOString(),
  }
  saveRecordOverlay(overlay)
  localStorage.setItem(SANDBOX_KEY, JSON.stringify({ n: 37, real, weak }))
  return overlay['37']
}

export function clearDemoOverlays() {
  localStorage.removeItem(RECORDS_KEY)
  localStorage.removeItem(SANDBOX_KEY)
}

export function getSandboxInfo() {
  try {
    return JSON.parse(localStorage.getItem(SANDBOX_KEY) || 'null')
  } catch {
    return null
  }
}

// Placeholder for columns whose counting rules are not confirmed yet.
const NOT_AVAILABLE = 'NA'

const HEX_DENSITY = Math.PI / (2 * Math.sqrt(3))

// Cantrell's conjectured upper bound on 1/radius.
function cantrellBound(n) {
  const rho = HEX_DENSITY
  return 1 + (Math.sqrt((4 * rho - 1) ** 2 + 16 * rho * (n - 1)) - 1) / (4 * rho)
}

// Same definitions and precision as the catalogue rows in cci.json:
// distance = 2r / (1 - r) (point packing in the unit circle), ratio = 1 / r.
export function deriveCciMetrics(n, radius) {
  const r = Number(radius)
  const ratio = 1 / r
  return {
    distance: n >= 2 && r < 1 ? ((2 * r) / (1 - r)).toFixed(12) : null,
    ratio: ratio.toFixed(10),
    cantrellViolated: ratio > cantrellBound(n),
  }
}

export function mergeRowsWithOverlay(rows) {
  const overlay = loadRecordOverlay()
  if (!Object.keys(overlay).length) return rows
  return rows.map((row) => {
    const o = overlay[String(row.n)]
    if (!o) return row
    // Derived on every load, so records stored before this fix are corrected too.
    const accepted =
      o.source === 'submission'
        ? {
            ...deriveCciMetrics(row.n, o.radius),
            contacts: NOT_AVAILABLE,
            loose: NOT_AVAILABLE,
            boundary: NOT_AVAILABLE,
            core: NOT_AVAILABLE,
            symmetry: NOT_AVAILABLE,
          }
        : null
    return {
      ...row,
      ...accepted,
      radius: String(o.radius),
      density: o.density != null ? String(o.density) : row.density,
      authors: o.authors || row.authors,
      reference: o.reference || row.reference,
      overlaySource: o.source,
      packingId: o.packingId || null,
      fromSubmission: o.source === 'submission' || o.source === 'sandbox',
    }
  })
}
