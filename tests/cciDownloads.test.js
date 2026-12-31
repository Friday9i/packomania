import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import { applyAcceptedRecord, enableBeatableSandbox, mergeRowsWithOverlay } from '../src/data/recordsStore.js'
import { displayAuthor20261231, displayDistBest, displayDistPacko, displayedDistanceTriple, firstBestDistanceIndex, getArchive, getPacking, packingName, indexCatalogue, tableToText } from '../src/lib/cciDownloads.js'
import { formatChunk, readIndex } from '../scripts/format-cci-packings.mjs'
import { fillResultsRows } from '../src/lib/cciResultsRows.js'
import { formatMetric, formatPacking, truncateDecimals } from '../src/lib/precision.js'
import { fileURLToPath } from 'node:url'
import { isPackingFile, parsePckText } from '../src/lib/pck.js'

const { rows, references } = JSON.parse(readFileSync(new URL('../src/data/cci.json', import.meta.url)))
const dir = new URL('../public/cci-packings/', import.meta.url)
const cat = indexCatalogue(JSON.parse(readFileSync(new URL('index.json', dir))))
const read = (f) => new Uint8Array(readFileSync(new URL(f, dir)))
const stored = new Map([['id1', '0.021\nTester\n0 0\n']])
const exported = formatPacking(stored.get('id1'), 2000)
const deps = {
  catalogue: async () => cat,
  chunk: async (f) => read(f),
  slice: async (e) => read(e.file).subarray(e.offset, e.offset + e.packedSize),
  loadPacking: async (id) => stored.get(id) ?? null,
}
const byN = (list, n) => list.find((r) => r.n === n)

beforeEach(() => {
  const store = new Map()
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  }
})

function seed() {
  applyAcceptedRecord(2000, { radius: 0.021, density: 0.882, authors: 'Tester', packingId: 'id1' })
  applyAcceptedRecord(2001, { radius: 0.021, density: 0.882, authors: 'Old' })
  return mergeRowsWithOverlay(rows)
}

test('every catalogue row has a parseable packing', async () => {
  assert.equal(cat.byN.size, rows.length)
  for (const n of [1, 91, 3877]) {
    const p = parsePckText((await getPacking(byN(rows, n), deps)).text)
    assert.equal(p.packing.n, n)
  }
})

test('accepted rows never fall back to the catalogue packing', async () => {
  const merged = seed()
  assert.equal((await getPacking(byN(merged, 2000), deps)).text, exported)
  assert.deepEqual(await getPacking(byN(merged, 2001), deps), { missing: true })
  const a = await getArchive(merged.filter((r) => r.n >= 1999 && r.n <= 2001), deps)
  assert.equal(a.count, 2)
  assert.deepEqual(a.missing, [2001])
  assert.equal(inflateRawSync(a.parts[3]).toString(), exported)
})

test('an accepted packing for an N without a Packo row can be downloaded', async () => {
  const text = '0.01\nGap Tester\n0 0\n'
  stored.set('gap1', text)
  applyAcceptedRecord(2601, { radius: 0.01, density: 0.2601, authors: 'Gap Tester', packingId: 'gap1' })
  const merged = mergeRowsWithOverlay(fillResultsRows(rows))
  const row = byN(merged, 2601)
  const packing = await getPacking(row, deps)
  assert.equal(packing.source, 'accepted')
  assert.equal(packing.text, formatPacking(text, 2601))
  const archive = await getArchive(merged.filter((item) => item.n === 2600 || item.n === 2601), deps)
  assert.equal(archive.count, 2)
  assert.deepEqual(archive.missing, [])
})

test('the sandbox row keeps the catalogue packing', async () => {
  enableBeatableSandbox(rows)
  assert.equal((await getPacking(byN(mergeRowsWithOverlay(rows), 37), deps)).source, 'catalogue')
})

test('table text mirrors displayed values', () => {
  const lines = tableToText(seed(), references).trimEnd().split('\n').map((l) => {
    const c = l.trim().split(/\s+/)
    return c.at(-2) === 'demo' && c.at(-1) === 'submission' ? [...c.slice(0, -2), 'demo submission'] : c
  })
  assert.equal(lines.length, rows.length + 1)
  assert.deepEqual(lines[0].slice(0, 6), ['n', 'radius', 'dist-Packo-261130', 'dist-best_261215', 'dist-best_261231', 'ratio'])
  assert.match(tableToText(seed(), references).split('\n')[0], /Author\/ref Packo\s+Author 2026-12-31\s+reference/)
  assert.deepEqual(lines[1], ['1', '1.0000000000000', 'NA', '—', '—', '1.0000000000', '1.0000000000000', '1', '—', '1', '—', 'C₁', '—', 'NA', '—'])
  const n2 = lines.find((l) => l[0] === '2')
  assert.deepEqual(n2.slice(3, 5), ['2.0000000000000', '2.0000000000000'])
  const n140 = lines.find((l) => l[0] === '140')
  assert.deepEqual(n140.slice(3, 5), ['0.1658405388532', '0.1658405388532'])
  const r = lines.find((l) => l[0] === '2000')
  assert.deepEqual(r.slice(2, 6), [displayDistPacko(2000), displayDistBest(2000, 0), displayDistBest(2000, 1), (1 / 0.021).toFixed(10)])
  assert.equal(r.includes('Tester'), true)
  assert.equal(r.at(-1), 'demo submission')
  assert.match(tableToText(seed(), references).split('\n').find((line) => line.trim().startsWith('2000 ')), /Tester\s+Karl Desfontaines\s+demo submission/)
})

test('packings use .txt and uploads still accept .pck', async () => {
  assert.equal(packingName(91), 'cci91.txt')
  const a = await getArchive([byN(rows, 91)], deps)
  assert.ok(Buffer.from(a.parts.at(-1)).includes(Buffer.from('cci91.txt', 'utf16le')))
  for (const f of ['cci91.txt', 'CCI91.TXT', 'cci91.pck']) assert.ok(isPackingFile(f))
  assert.ok(!isPackingFile('cci91.csv'))
  assert.match(parsePckText(tableToText(rows.slice(0, 3), references)).error, /summary table/)
})

test('export precision truncates toward zero', () => {
  assert.equal(truncateDecimals('1.239', 2), '1.23')
  assert.equal(truncateDecimals('-1.239', 2), '-1.23')
  assert.equal(truncateDecimals(0.29, 2), '0.29')
  assert.equal(truncateDecimals('-0.001', 2), '0.00')
  assert.equal(truncateDecimals(1.5e-7, 8), '0.00000015')
  assert.equal(truncateDecimals('-.5', 2), '-0.50')
  assert.equal(formatMetric('0.020949969819937398'), '0.0209499698199')
  const out = formatPacking('# c\r\n0.12345678901239\r\nA B\r\n-0.12345678901234569,0.5 9\r\n', 1)
  assert.equal(out.trimEnd().split('\n').at(-1), '   1  -0.1234567890123456   0.5000000000000000  0.1234567890123')
  const back = parsePckText(out).packing
  assert.deepEqual([back.radius, back.author, back.points], [0.1234567890123, 'A B', [{ x: -0.1234567890123456, y: 0.5 }]])
  assert.equal(parsePckText('1 0 0 0.1\n2 0.5 0 0.2').ok, false)
  const path = fileURLToPath(dir)
  const { data, chunk } = formatChunk(path, readIndex(path).chunks[0])
  const text = inflateRawSync(data.subarray(0, chunk.entries[0][3])).toString()
  assert.match(text, /coordinates of cci1\n# author: unknown\n[\s\S]* 1\.0000000000000\n$/)
  assert.equal(chunk.entries[0][1], '1.000000000000')
})

test('table text truncates density', () => {
  const line = tableToText(seed(), references).split('\n').find((l) => l.startsWith('2000 ')) 
  assert.equal(line.split(/\s+/)[6], '0.8820000000000')
})

test('table text uses fixed-width columns', () => {
  const lines = tableToText(seed(), references).trimEnd().split('\n')
  assert.ok(!lines.some((l) => l.includes('\t')))
  const at = lines[0].indexOf('Author/ref Packo')
  assert.ok(lines.find((l) => l.startsWith('2000 ')).slice(at).startsWith('Tester'))
})

test('the first displayed best distance is bolded, including ties', () => {
  assert.equal(firstBestDistanceIndex(['0.1320170970200', '0.1320170970198', '0.1320170970199']), 0)
  assert.equal(firstBestDistanceIndex(['2.0000000000000', '2.0000000000000', '2.0000000000000']), 0)
  assert.equal(firstBestDistanceIndex(['NA', '0.0326923484266', '0.0326923484266']), 1)
  assert.equal(firstBestDistanceIndex(['NA', '0.0374254242709', '0.0374375720028']), 2)
  assert.equal(firstBestDistanceIndex(['—', '—', '—']), -1)
  const n218 = rows.find((r) => r.n === 218)
  assert.deepEqual(displayedDistanceTriple(n218), ['0.1320170970198', '0.1320170970198', '0.1320170970199'])
  assert.equal(firstBestDistanceIndex(displayedDistanceTriple(n218)), 2)
  const n3427 = rows.find((r) => r.n === 3427)
  assert.deepEqual(displayedDistanceTriple(n3427), ['0.0326923484266', '0.0326923484266', '0.0326923484266'])
  assert.equal(firstBestDistanceIndex(displayedDistanceTriple(n3427)), 0)
  assert.equal(displayDistPacko(5000), '0.0270166211730')
  assert.equal(displayDistPacko(1), null)
  assert.equal(displayDistPacko(5023), null)
})

test('Author 2026-12-31 follows the bold distance', () => {
  const n3427 = rows.find((r) => r.n === 3427)
  const n140 = rows.find((r) => r.n === 140)
  const n218 = rows.find((r) => r.n === 218)
  assert.equal(firstBestDistanceIndex(displayedDistanceTriple(n3427)), 0)
  assert.equal(displayAuthor20261231(n3427, references), 'Eckard Specht')
  assert.equal(firstBestDistanceIndex(displayedDistanceTriple(n140)), 1)
  assert.equal(displayAuthor20261231(n140, references), 'Karl Desfontaines')
  assert.equal(firstBestDistanceIndex(displayedDistanceTriple(n218)), 2)
  assert.equal(displayAuthor20261231(n218, references), 'Karl Desfontaines')
  const text = tableToText(rows, references)
  assert.match(text.split('\n')[0], /Author\/ref Packo\s+Author 2026-12-31\s+reference/)
  assert.match(text.split('\n').find((line) => line.trim().startsWith('3427 ')), /Eckard Specht\s+Eckard Specht\s+\[31\]/)
  assert.match(text.split('\n').find((line) => line.trim().startsWith('140 ')), /Karl Desfontaines\s+\[21\]/)
})

test('snapshot distances truncate toward zero and leave unmatched N empty', () => {
  assert.equal(displayDistBest(1, 0), null)
  assert.equal(displayDistBest(1, 1), null)
  assert.equal(displayDistBest(2, 0), '2.0000000000000')
  assert.equal(displayDistBest(6, 1), '1.0000000000000')
  assert.equal(displayDistBest(140, 0), '0.1658405388532')
  assert.equal(displayDistBest(140, 1), '0.1658405388532')
  assert.equal(displayDistBest(218, 0), '0.1320170970198')
  assert.equal(displayDistBest(218, 1), '0.1320170970199')
})
