import { distBestByN } from '../data/distBestSnapshot.js'
import { distPackoByN } from '../data/packoDistances.js'
import { formatMetric, formatPacking } from './precision.js'
import { buildSevenZip, crc32, deflateEntry, inflateRaw } from './sevenZip.js'

const BASE = '/cci-packings/'
const EMPTY = '—'

export const packingName = (n) => `cci${n}.txt`
export const formatSymmetry = (sym) => sym || 'C₁'

export function authorParts({ authors, reference, refIds = [] }, references = []) {
  const ref = refIds[0] != null ? references.find((r) => r.id === refIds[0]) : null
  return {
    ref,
    label: authors || ref?.authors || null,
    cite: reference || (refIds[0] != null ? `[${refIds[0]}]` : null),
  }
}

// Accepted rows derive distance from the full radius so the extra digits are real.
export function displayDistance(row) {
  if (row.distance == null) return row.distance
  if (row.overlaySource === 'submission') {
    const r = Number(row.radius)
    return formatMetric((2 * r) / (1 - r))
  }
  return formatMetric(row.distance)
}

export function displayDistBest(n, index) {
  const pair = distBestByN[n]
  return pair ? formatMetric(pair[index]) : null
}

export function displayDistPacko(n) {
  const value = distPackoByN[n]
  return value == null ? null : formatMetric(value)
}

const DISPLAYED_DISTANCE = /^\d+\.\d{13}$/

function compareDisplayedDistance(a, b) {
  const [ai, af] = a.split('.')
  const [bi, bf] = b.split('.')
  if (ai.length !== bi.length) return ai.length - bi.length
  if (ai !== bi) return ai < bi ? -1 : 1
  if (af !== bf) return af < bf ? -1 : 1
  return 0
}

// Best is the largest displayed value. Ties keep the first column:
// dist-Packo-261130, then dist-best_261215, then dist-best_261231.
export function firstBestDistanceIndex(values) {
  let best = -1
  for (let i = 0; i < values.length; i += 1) {
    if (!DISPLAYED_DISTANCE.test(values[i] ?? '')) continue
    if (best < 0 || compareDisplayedDistance(values[i], values[best]) > 0) best = i
  }
  return best
}

export function displayedDistanceTriple(row) {
  return [
    displayDistPacko(row.n) ?? 'NA',
    displayDistBest(row.n, 0) ?? '—',
    displayDistBest(row.n, 1) ?? '—',
  ]
}

// Packo bold copies the Packo author. A bold dist-best cell is credited to
// Karl Desfontaines. Rows with no bold distance stay NA.
export function displayAuthor20261231(row, references = []) {
  const best = firstBestDistanceIndex(displayedDistanceTriple(row))
  if (best === 0) return authorParts(row, references).label || 'NA'
  if (best === 1 || best === 2) return 'Karl Desfontaines'
  return 'NA'
}

function displayMetric(row, key) {
  if (key === 'radius' || key === 'density') return formatMetric(row[key])
  if (key === 'distance' || key === 'dist-Packo-261130') return displayDistPacko(row.n) ?? 'NA'
  if (key === 'dist-best_261215') return displayDistBest(row.n, 0)
  if (key === 'dist-best_261231') return displayDistBest(row.n, 1)
  return row[key]
}

const METRICS = [
  'radius',
  'dist-Packo-261130',
  'dist-best_261215',
  'dist-best_261231',
  'ratio',
  'density',
  'contacts',
  'loose',
  'boundary',
  'core',
]

export function tableToText(rows, references) {
  const cell = (v) => (v == null ? EMPTY : String(v).replace(/[\t\r\n]+/g, ' '))
  const lines = [['n', ...METRICS, 'symmetry', 'Author/ref Packo', 'Author 2026-12-31', 'reference']]
  for (const r of rows) {
    const { label, cite } = authorParts(r, references)
    lines.push(
      [r.n, ...METRICS.map((k) => displayMetric(r, k)), formatSymmetry(r.symmetry), label, displayAuthor20261231(r, references), cite].map(cell),
    )
  }
  // Space-padded columns; numbers right-aligned, labels left-aligned.
  const widths = lines[0].map((_, i) => lines.reduce((w, l) => Math.max(w, l[i].length), 0))
  const numeric = METRICS.length + 1
  return (
    lines
      .map((l) => l.map((v, i) => (i < numeric ? v.padStart(widths[i]) : v.padEnd(widths[i]))).join('  ').trimEnd())
      .join('\n') + '\n'
  )
}

async function get(url, init) {
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`Could not load catalogue packings (HTTP ${res.status}).`)
  return res
}

export function indexCatalogue(index) {
  const byN = new Map()
  for (const chunk of index.chunks) {
    let offset = 0
    for (const [n, radius, , packedSize, size, crc] of chunk.entries) {
      byN.set(n, { n, radius, file: chunk.file, offset, packedSize, size, crc })
      offset += packedSize
    }
  }
  return { ...index, byN }
}

let cataloguePromise
export function loadCatalogue() {
  cataloguePromise ??= get(BASE + 'index.json')
    .then((r) => r.json())
    .then(indexCatalogue)
    .catch((err) => {
      cataloguePromise = undefined
      throw err
    })
  return cataloguePromise
}

async function fetchChunk(file) {
  return new Uint8Array(await (await get(BASE + file)).arrayBuffer())
}

async function fetchSlice({ file, offset, packedSize }) {
  const res = await get(BASE + file, { headers: { Range: `bytes=${offset}-${offset + packedSize - 1}` } })
  const bytes = new Uint8Array(await res.arrayBuffer())
  return res.status === 206 ? bytes : bytes.subarray(offset, offset + packedSize)
}

// The weakened sandbox row has no packing of its own and keeps the catalogue one.
const isAccepted = (row) => row.overlaySource === 'submission'

/** Returns { text, source, radius } or { missing: true }. */
export async function getPacking(row, { loadPacking, catalogue = loadCatalogue, slice = fetchSlice }) {
  if (isAccepted(row)) {
    const text = await loadPacking(row.packingId)
    return text ? { text: formatPacking(text, row.n), source: 'accepted', radius: row.radius } : { missing: true }
  }
  const entry = (await catalogue()).byN.get(row.n)
  if (!entry) return { missing: true }
  const raw = await inflateRaw(await slice(entry))
  if (crc32(raw) !== entry.crc) throw new Error(`Catalogue data for N=${row.n} is damaged.`)
  return { text: new TextDecoder().decode(raw), source: 'catalogue', radius: entry.radius }
}

export async function getArchive(rows, { loadPacking, catalogue = loadCatalogue, chunk = fetchChunk, onProgress }) {
  const { byN, chunks } = await catalogue()
  const loaded = new Map()
  const queue = chunks.map((c) => c.file)
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const file = queue.shift()
        loaded.set(file, await chunk(file))
        onProgress?.(loaded.size / chunks.length)
      }
    }),
  )

  const entries = []
  const missing = []
  for (const row of rows) {
    const name = packingName(row.n)
    if (isAccepted(row)) {
      const text = await loadPacking(row.packingId)
      if (text) entries.push(await deflateEntry(name, formatPacking(text, row.n)))
      else missing.push(row.n)
      continue
    }
    const e = byN.get(row.n)
    if (!e) {
      missing.push(row.n)
      continue
    }
    const packed = loaded.get(e.file).subarray(e.offset, e.offset + e.packedSize)
    entries.push({ name, packed, size: e.size, crc: e.crc })
  }
  return { parts: buildSevenZip(entries), count: entries.length, missing }
}

export function saveFile(parts, name, type) {
  const url = URL.createObjectURL(new Blob(parts, { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
