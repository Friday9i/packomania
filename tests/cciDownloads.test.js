import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import { applyAcceptedRecord, enableBeatableSandbox, mergeRowsWithOverlay } from '../src/data/recordsStore.js'
import { getArchive, getPacking, packingName, indexCatalogue, tableToText } from '../src/lib/cciDownloads.js'
import { formatChunk, readIndex } from '../scripts/format-cci-packings.mjs'
import { formatPackingRadius, formatRadius } from '../src/lib/precision.js'
import { fileURLToPath } from 'node:url'
import { isPackingFile, parsePckText } from '../src/lib/pck.js'

const { rows, references } = JSON.parse(readFileSync(new URL('../src/data/cci.json', import.meta.url)))
const dir = new URL('../public/cci-packings/', import.meta.url)
const cat = indexCatalogue(JSON.parse(readFileSync(new URL('index.json', dir))))
const read = (f) => new Uint8Array(readFileSync(new URL(f, dir)))
const stored = new Map([['id1', '0.021\nTester\n0 0\n']])
const exported = '0.02100000000000000\nTester\n0 0\n'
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

test('the sandbox row keeps the catalogue packing', async () => {
  enableBeatableSandbox(rows)
  assert.equal((await getPacking(byN(mergeRowsWithOverlay(rows), 37), deps)).source, 'catalogue')
})

test('table text mirrors displayed values', () => {
  const lines = tableToText(seed(), references).trim().split('\n').map((l) => l.split('\t'))
  assert.equal(lines.length, rows.length + 1)
  assert.deepEqual(lines[1], ['1', '1.000000000000000', '—', '1.0000000000', '1.000000000000', '1', '—', '1', '—', 'C₁', '—', '—'])
  const r = lines.find((l) => l[0] === '2000')
  assert.deepEqual(r.slice(2, 4), [((2 * 0.021) / (1 - 0.021)).toPrecision(13), (1 / 0.021).toFixed(10)])
  assert.deepEqual(r.slice(5), ['NA', 'NA', 'NA', 'NA', 'NA', 'Tester', 'demo submission'])
})

test('packings use .txt and uploads still accept .pck', async () => {
  assert.equal(packingName(91), 'cci91.txt')
  const a = await getArchive([byN(rows, 91)], deps)
  assert.ok(Buffer.from(a.parts.at(-1)).includes(Buffer.from('cci91.txt', 'utf16le')))
  for (const f of ['cci91.txt', 'CCI91.TXT', 'cci91.pck']) assert.ok(isPackingFile(f))
  assert.ok(!isPackingFile('cci91.csv'))
  assert.match(parsePckText(tableToText(rows.slice(0, 3), references)).error, /summary table/)
})

test('export precision changes only the radius line', () => {
  assert.equal(formatRadius('0.020949969819937398'), '0.02094996981993740')
  assert.equal(formatPackingRadius('# c\r\n0.5\r\nA\r\n0.1 0.2\r\n'), '# c\r\n0.5000000000000000\r\nA\r\n0.1 0.2\r\n')
  const path = fileURLToPath(dir)
  const { data, chunk } = formatChunk(path, readIndex(path).chunks[0])
  const text = inflateRawSync(data.subarray(0, chunk.entries[0][3])).toString()
  assert.equal(text, '1.000000000000000\nunknown\n0.000000000000 0.000000000000\n')
  assert.equal(chunk.entries[0][1], '1.000000000000')
})
