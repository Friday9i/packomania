import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { groupOverview, rangeForN } from '../src/lib/overviewRanges.js'

const { rows, overview } = JSON.parse(readFileSync(new URL('../src/data/cci.json', import.meta.url)))

test('overview range labels stay on the 500-wide bounds and link to a source page', () => {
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
})

test('each labeled range shows the overlapping row span, starting at N=2', () => {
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
  ])
  const span = (range) => rows.filter((row) => row.n >= range.rowFrom && row.n <= range.rowTo)
  const first = span(g[0])
  const second = span(g[1])
  const third = span(g[2])
  assert.equal(first[0].n, 2)
  assert.equal(first.at(-1).n, 505)
  assert.equal(first.length, 504)
  assert.equal(first.some((row) => row.n === 1), false)
  assert.equal(second[0].n, 495)
  assert.equal(second.at(-1).n, 1005)
  assert.equal(second.length, 511)
  assert.ok(first.some((row) => row.n === 495) && second.some((row) => row.n === 495))
  assert.ok(first.some((row) => row.n === 505) && second.some((row) => row.n === 505))
  assert.equal(third[0].n, 995)
  assert.ok(second.some((row) => row.n === 1005) && third.some((row) => row.n === 1005))
  assert.equal(span(g.at(-1)).at(-1).n, 3877)
  assert.deepEqual(rows.filter((row) => !g.some((range) => row.n >= range.rowFrom && row.n <= range.rowTo)).map((row) => row.n), [1])
  assert.equal(rangeForN(g, 500).label, '1–500')
  assert.equal(rangeForN(g, 500, g[1]).label, '500–1000')
  assert.equal(rangeForN(g, 1), null)
})
