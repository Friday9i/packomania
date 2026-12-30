import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { groupOverview } from '../src/lib/overviewRanges.js'

const { rows, overview } = JSON.parse(readFileSync(new URL('../src/data/cci.json', import.meta.url)))

test('overview ranges of 500 cover every row and link to a source page', () => {
  const g = groupOverview(rows, overview)
  assert.deepEqual(g.map((r) => r.href.split('/').pop()),
    ['d1.html', 'd42.html', 'd84.html', 'd126.html', 'd167.html', 'd209.html', 'cci3001.html', 'cci3505.html'])
  assert.equal(g[0].label, '1–500')
  assert.equal(g[7].label, '3501–4000')
  assert.ok(rows.every((row) => g.some((r) => row.n >= r.from && row.n <= r.to)))
})
