import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  applyAcceptedRecord,
  clearDemoOverlays,
  getBestForN,
  deriveCciMetrics,
  enableBeatableSandbox,
  mergeRowsWithOverlay,
} from '../src/data/recordsStore.js'

import { judgeAgainstRecord } from '../src/lib/pck.js'
import { fillResultsRows } from '../src/lib/cciResultsRows.js'
import { displayedDistanceTriple } from '../src/lib/cciDownloads.js'

const { rows } = JSON.parse(readFileSync(new URL('../src/data/cci.json', import.meta.url)))
const byN = (list, n) => list.find((r) => r.n === n)

beforeEach(() => {
  const store = new Map()
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  }
})

function assertAccepted(row, radius) {
  assert.equal(row.radius, String(radius))
  assert.equal(row.distance, ((2 * radius) / (1 - radius)).toFixed(12))
  assert.equal(row.ratio, (1 / radius).toFixed(10))
  for (const key of ['contacts', 'loose', 'boundary', 'core', 'symmetry']) {
    assert.equal(row[key], 'NA', key)
  }
}

test('derived metrics match every catalogue row', () => {
  for (const row of rows) {
    const m = deriveCciMetrics(row.n, row.radius)
    if (row.distance == null) assert.equal(m.distance, null)
    else assert.ok(Math.abs(m.distance - row.distance) < 5e-12, `distance n=${row.n}`)
    assert.ok(Math.abs(m.ratio - row.ratio) < 5e-9, `ratio n=${row.n}`)
    assert.equal(m.cantrellViolated, row.cantrellViolated, `cantrell n=${row.n}`)
  }
})

test('without accepted records the catalogue is unchanged', () => {
  assert.equal(mergeRowsWithOverlay(rows), rows)
})

test('an accepted packing for an N without a Packo row appears in Results', () => {
  const radius = 0.01
  const gap = fillResultsRows(rows).find((row) => row.n === 2601)
  assert.equal(gap.gap, true)
  assert.equal(gap.radius, 'NA')
  const distances = displayedDistanceTriple(gap)
  applyAcceptedRecord(2601, { radius, density: 2601 * radius ** 2, authors: 'Gap Tester', packingId: 'gap-pack' })
  const merged = mergeRowsWithOverlay(fillResultsRows(rows))
  const accepted = merged.find((row) => row.n === 2601)
  assertAccepted(accepted, radius)
  assert.equal(accepted.density, String(2601 * radius ** 2))
  assert.equal(accepted.authors, 'Gap Tester')
  assert.equal(accepted.overlaySource, 'submission')
  assert.equal(accepted.packingId, 'gap-pack')
  assert.deepEqual(displayedDistanceTriple(accepted), distances)
  assert.equal(merged.find((row) => row.n === 2602).radius, 'NA')
  assert.equal(merged.length, 5023)
})

test('a newly accepted packing updates only its own row', () => {
  const radius = 0.020931
  applyAcceptedRecord(2002, { radius, density: 2002 * radius ** 2, authors: 'Tester' })
  const merged = mergeRowsWithOverlay(rows)
  assertAccepted(byN(merged, 2002), radius)
  merged.forEach((row, i) => {
    if (row.n !== 2002) assert.equal(row, rows[i])
  })
})

test('records stored in the old format are recomputed on load', () => {
  const old = (n, radius) => ({
    n, radius, density: n * radius ** 2, authors: 'Tester',
    reference: 'demo submission', source: 'submission', updatedAt: '2026-12-01T00:00:00.000Z',
  })
  localStorage.setItem(
    'packomania.demo.records',
    JSON.stringify({ 2000: old(2000, 0.020946), 2001: old(2001, 0.020937) }),
  )
  const merged = mergeRowsWithOverlay(rows)
  assertAccepted(byN(merged, 2000), 0.020946)
  assertAccepted(byN(merged, 2001), 0.020937)
})

test('an improvement past the Cantrell bound clears the orange flag', () => {
  assert.equal(byN(rows, 586).cantrellViolated, true)
  applyAcceptedRecord(586, { radius: 0.039, density: 586 * 0.039 ** 2, authors: 'Tester' })
  assert.equal(byN(mergeRowsWithOverlay(rows), 586).cantrellViolated, false)
})

test('the sandbox row keeps its catalogue columns until a packing is accepted', () => {
  enableBeatableSandbox(rows)
  assert.equal(byN(mergeRowsWithOverlay(rows), 37).contacts, byN(rows, 37).contacts)
})

test('resetting demo data lets the same packings be accepted again', () => {
  const earlier = { 2000: 0.020949969819937398, 2001: 0.020938359230027983, 2002: 0.02093441727618241 }
  const judge = (n) => {
    const radius = earlier[n]
    return judgeAgainstRecord({}, { ok: true, n, radius, density: n * radius ** 2 }, getBestForN(n, rows)).status
  }
  for (const n of [2000, 2001, 2002]) {
    assert.equal(byN(rows, n).contacts, 'NA')
    applyAcceptedRecord(n, { radius: earlier[n], density: n * earlier[n] ** 2, authors: 'Tester' })
    assert.equal(judge(n), 'rejected')
  }
  clearDemoOverlays()
  for (const n of [2000, 2001, 2002]) assert.equal(judge(n), 'accepted')
})
