import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { groupOverview, rangeForN } from '../src/lib/overviewRanges.js'

const { rows, overview } = JSON.parse(readFileSync(new URL('../src/data/cci.json', import.meta.url)))

test('overview ranges of 500 cover every row and link to a source page', () => {
  const g = groupOverview(rows, overview)
  assert.deepEqual(g.map((r) => r.href.split('/').pop()),
    ['d1.html', 'd42.html', 'd84.html', 'd125.html', 'd167.html', 'd209.html', 'cci3000.html', 'cci3505.html'])
  assert.deepEqual(g.map((r) => r.label), [
    '1–500',
    '500–1000',
    '1000–1500',
    '1500–2000',
    '2000–2500',
    '2500–3000',
    '3000–3500',
    '3500–4000',
  ])
  assert.equal(g[0].from, 1)
  assert.equal(g.at(-1).to, 4000)
  assert.ok(rows.every((row) => g.some((r) => row.n >= r.from && row.n <= r.to)))
})

test('consecutive ranges share one boundary N and an interior range has 501 rows', () => {
  const g = groupOverview(rows, overview)
  for (let i = 0; i < g.length - 1; i += 1) {
    assert.equal(g[i].to, g[i + 1].from)
  }
  const first = rows.filter((row) => row.n >= g[0].from && row.n <= g[0].to)
  const interior = rows.filter((row) => row.n >= 500 && row.n <= 1000)
  const next = rows.filter((row) => row.n >= 1000 && row.n <= 1500)
  const last = rows.filter((row) => row.n >= g.at(-1).from && row.n <= g.at(-1).to)
  assert.equal(first[0].n, 1)
  assert.equal(first.at(-1).n, 500)
  assert.equal(first.length, 500)
  assert.equal(interior.length, 501)
  assert.equal(interior[0].n, 500)
  assert.equal(interior.at(-1).n, 1000)
  assert.equal(next[0].n, 1000)
  assert.equal(last.at(-1).n, 3877)
  assert.equal(rangeForN(g, 1000).label, '500–1000')
  assert.equal(rangeForN(g, 1000, g[2]).label, '1000–1500')
})
