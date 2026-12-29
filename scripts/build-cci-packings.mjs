// Builds the catalogue .pck snapshot served from public/cci-packings.
// Usage: node scripts/build-cci-packings.mjs <dir with cciN.txt> <author.txt> <source date>
// Source: https://www.packomania.com/cci/txt/cci_coords.tar.gz and author.txt
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deflateRawSync, crc32 } from 'node:zlib'

const [dir, authorFile, sourceDate] = process.argv.slice(2)
if (!sourceDate) throw new Error('Usage: build-cci-packings.mjs <dir> <author.txt> <date>')

const CHUNK_BYTES = 1024 * 1024
const out = new URL('../public/cci-packings/', import.meta.url)
const { rows } = JSON.parse(readFileSync(new URL('../src/data/cci.json', import.meta.url)))

const sourceAuthors = new Map()
for (const line of readFileSync(authorFile, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^(\d+)\s+(.+)$/)
  if (m) sourceAuthors.set(Number(m[1]), m[2].trim().replace('&Ouml;', 'Ö').replace('&aring;', 'å'))
}

const packings = rows.map((row) => {
  const lines = readFileSync(join(dir, `cci${row.n}.txt`), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => l.trim().split(/\s+/))
  const radius = lines[0]?.[3]
  if (lines.length !== row.n || lines.some((l) => l.length !== 4 || l[3] !== radius)) {
    throw new Error(`Unexpected source data for N=${row.n}`)
  }
  return { row, radius, coords: lines.map((l) => `${l[1]} ${l[2]}`).join('\n') }
})

// Reuse the table's spelling of an author when the source names the same people.
const spelling = new Map()
for (const { row, radius } of packings) {
  if (radius === row.radius && row.authors) spelling.set(sourceAuthors.get(row.n), row.authors)
}

const authors = []
const chunks = []
let parts = []
let length = 0
let entries = []

function flush() {
  if (!entries.length) return
  const buf = Buffer.concat(parts)
  const file = `${createHash('sha256').update(buf).digest('hex').slice(0, 12)}.bin`
  writeFileSync(new URL(file, out), buf)
  chunks.push({ file, entries })
  parts = []
  length = 0
  entries = []
}

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })

let newer = 0
for (const { row, radius, coords } of packings) {
  const src = sourceAuthors.get(row.n) || 'unknown'
  if (radius !== row.radius) newer++
  const author = radius === row.radius ? row.authors || 'unknown' : spelling.get(src) || src
  let a = authors.indexOf(author)
  if (a < 0) a = authors.push(author) - 1
  const raw = Buffer.from(`${radius}\n${author}\n${coords}\n`)
  const packed = deflateRawSync(raw, { level: 9 })
  if (length && length + packed.length > CHUNK_BYTES) flush()
  entries.push([row.n, radius, a, packed.length, raw.length, crc32(raw)])
  parts.push(packed)
  length += packed.length
}
flush()

writeFileSync(
  new URL('index.json', out),
  JSON.stringify({ sourceDate, differsFromTable: newer, authors, chunks }),
)
console.log(`${packings.length} packings in ${chunks.length} chunks; ${newer} differ from the table`)
