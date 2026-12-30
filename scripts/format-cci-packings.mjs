// Re-encodes the packing snapshot with the export radius precision.
// The committed snapshot in public/cci-packings stays untouched.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib'
import { formatPackingRadius } from '../src/lib/precision.js'

export function readIndex(dir) {
  return JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'))
}

export function formatChunk(dir, chunk) {
  const src = readFileSync(join(dir, chunk.file))
  let offset = 0
  const parts = []
  const entries = chunk.entries.map(([n, radius, author, packedSize]) => {
    const text = inflateRawSync(src.subarray(offset, offset + packedSize)).toString('utf8')
    offset += packedSize
    const raw = Buffer.from(formatPackingRadius(text))
    const packed = deflateRawSync(raw, { level: 6 })
    parts.push(packed)
    return [n, radius, author, packed.length, raw.length, crc32(raw)]
  })
  const data = Buffer.concat(parts)
  const file = `${createHash('sha256').update(data).digest('hex').slice(0, 12)}.bin`
  return { data, chunk: { file, entries } }
}

export function formatAll(dir) {
  const index = readIndex(dir)
  const files = new Map()
  index.chunks = index.chunks.map((c) => {
    const { data, chunk } = formatChunk(dir, c)
    files.set(chunk.file, data)
    return chunk
  })
  files.set('index.json', JSON.stringify(index))
  return files
}

export function cciPackingPrecision() {
  let outDir
  return {
    name: 'cci-packing-precision',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir, 'cci-packings')
    },
    configureServer(server) {
      let files
      server.middlewares.use('/cci-packings', (req, res, next) => {
        files ??= formatAll(join(server.config.publicDir, 'cci-packings'))
        const name = req.url.split('?')[0].slice(1)
        if (!files.has(name)) return next()
        res.setHeader('Content-Type', name.endsWith('.json') ? 'application/json' : 'application/octet-stream')
        res.end(files.get(name))
      })
    },
    writeBundle() {
      const files = formatAll(outDir)
      rmSync(outDir, { recursive: true, force: true })
      mkdirSync(outDir)
      for (const [name, data] of files) writeFileSync(join(outDir, name), data)
    },
  }
}
