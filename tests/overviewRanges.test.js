import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fillResultsRows } from '../src/lib/cciResultsRows.js'
import { displayAuthor20261231, displayDistBest, displayDistPacko, tableToText } from '../src/lib/cciDownloads.js'
import { groupOverview, rangeForN } from '../src/lib/overviewRanges.js'

const { rows: catalogueRows, overview, references } = JSON.parse(readFileSync(new URL('../src/data/cci.json', import.meta.url)))
const rows = fillResultsRows(catalogueRows)

test('overview range labels stay on the 500-wide bounds through 5000', () => {
  const g = groupOverview(rows, overview)
  assert.deepEqual(g.map((r) => r.href?.split('/').pop() ?? null),
    ['d1.html', 'd42.html', 'd84.html', 'd125.html', 'd167.html', 'd209.html', 'cci3000.html', 'cci3505.html', null, null])
  assert.deepEqual(g.map((r) => r.label), [
    '1–500',
    '500–1000',
    '1000–1500',
    '1500–2000',
    '2000–2500',
    '2500–3000',
    '3000–3500',
    '3500–4000',
    '4000–4500',
    '4500–5000',
  ])
  assert.equal(g[0].from, 1)
  assert.equal(g.at(-1).to, 5000)
})

test('each labeled range shows the overlapping row span through N=5023', () => {
  const g = groupOverview(rows, overview)
  assert.deepEqual(g.map((r) => [r.rowFrom, r.rowTo]), [
    [2, 505],
    [495, 1005],
    [995, 1505],
    [1495, 2005],
    [1995, 2505],
    [2495, 3005],
    [2995, 3505],
    [3495, 4005],
    [3995, 4505],
    [4495, 5023],
  ])
  const span = (range) => rows.filter((row) => row.n >= range.rowFrom && row.n <= range.rowTo)
  const first = span(g[0])
  const last = span(g.at(-1))
  assert.equal(rows.length, 5023)
  assert.equal(rows[0].n, 1)
  assert.equal(rows.at(-1).n, 5023)
  assert.equal(first[0].n, 2)
  assert.equal(first.at(-1).n, 505)
  assert.equal(first.some((row) => row.n === 1), false)
  assert.equal(last[0].n, 4495)
  assert.equal(last.at(-1).n, 5023)
  assert.deepEqual(rows.filter((row) => !g.some((range) => row.n >= range.rowFrom && row.n <= range.rowTo)).map((row) => row.n), [1])
  assert.equal(rangeForN(g, 500).label, '1–500')
  assert.equal(rangeForN(g, 500, g[1]).label, '500–1000')
  assert.equal(rangeForN(g, 5023).label, '4500–5000')
  assert.equal(rangeForN(g, 1), null)
})

test('missing N keep dist-best values and NA in every other Results column', () => {
  const gap = rows.find((row) => row.n === 2612)
  const packo = rows.find((row) => row.n === 140)
  const catalogue = catalogueRows.find((row) => row.n === 140)
  assert.equal(gap.gap, true)
  assert.equal(gap.radius, 'NA')
  assert.equal(gap.distance, 'NA')
  assert.equal(gap.ratio, 'NA')
  assert.equal(gap.density, 'NA')
  assert.equal(gap.contacts, 'NA')
  assert.equal(gap.symmetry, 'NA')
  assert.equal(gap.authors, 'NA')
  assert.equal(gap.reference, null)
  assert.equal(gap.picture, null)
  assert.equal(displayDistBest(2612, 0), '0.0374254242709')
  assert.equal(displayDistBest(4000, 0), '0.0302249761828')
  assert.equal(displayDistBest(5000, 1), '0.0270193727967')
  assert.equal(displayDistPacko(5000), '0.0270166211730')
  assert.equal(displayDistPacko(2612), null)
  assert.equal(displayAuthor20261231(gap, references), 'Karl Desfontaines')
  assert.equal(displayAuthor20261231(rows.find((row) => row.n === 5000), references), 'Karl Desfontaines')
  assert.deepEqual(packo, catalogue)

  const lines = tableToText(rows, references).trimEnd().split('\n')
  assert.equal(lines.length, 5024)
  assert.match(lines[0], /dist-Packo-261130/)
  assert.match(lines[0], /Author\/ref Packo\s+Author 2026-12-31\s+reference/)
  const gapLine = lines.find((line) => line.trim().startsWith('2612 '))
  assert.equal(gapLine.trim().split(/\s+/)[2], 'NA')
  assert.match(gapLine, /0\.0374254242709/)
  assert.match(gapLine, /0\.0374375720028/)
  const n5000 = lines.find((line) => line.trim().startsWith('5000 '))
  assert.match(n5000, /0\.0270166211730/)
  assert.match(n5000, /0\.0270175806710/)
  const n5023 = lines.find((line) => line.trim().startsWith('5023 '))
  assert.ok(n5023)
  assert.equal(lines.some((line) => line.trim().startsWith('5024 ')), false)
})
