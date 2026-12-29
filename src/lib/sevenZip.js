/**
 * Minimal .7z writer: one Deflate-compressed stream per file.
 * Entries arrive already compressed, so prebuilt catalogue streams can be
 * copied straight into the archive.
 */

const CRC_TABLE = new Uint32Array(256).map((_, i) => {
  let c = i
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

export function crc32(bytes) {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

async function pipe(bytes, transform) {
  const stream = new Blob([bytes]).stream().pipeThrough(transform)
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

export const inflateRaw = (bytes) => pipe(bytes, new DecompressionStream('deflate-raw'))

export async function deflateEntry(name, text) {
  const raw = new TextEncoder().encode(text)
  return {
    name,
    packed: await pipe(raw, new CompressionStream('deflate-raw')),
    size: raw.length,
    crc: crc32(raw),
  }
}

class Writer {
  bytes = []
  byte(...b) {
    for (const v of b) this.bytes.push(v)
  }
  u32(v) {
    for (let i = 0; i < 4; i++) this.bytes.push(Math.floor(v / 2 ** (8 * i)) & 0xff)
  }
  u64(v) {
    for (let i = 0; i < 8; i++) this.bytes.push(Math.floor(v / 2 ** (8 * i)) & 0xff)
  }
  // 7z variable-length integer.
  num(v) {
    let first = 0
    let mask = 0x80
    let i = 0
    for (; i < 8; i++) {
      if (v < 2 ** (7 * (i + 1))) {
        first |= Math.floor(v / 2 ** (8 * i))
        break
      }
      first |= mask
      mask >>= 1
    }
    this.bytes.push(first)
    for (let k = 0; k < i; k++) this.bytes.push(Math.floor(v / 2 ** (8 * k)) & 0xff)
  }
  done() {
    return Uint8Array.from(this.bytes)
  }
}

/** @param {{name:string, packed:Uint8Array, size:number, crc:number}[]} entries */
export function buildSevenZip(entries) {
  const count = entries.length
  const packedTotal = entries.reduce((s, e) => s + e.packed.length, 0)
  const h = new Writer()
  h.byte(0x01, 0x04) // Header, MainStreamsInfo

  h.byte(0x06, 0x00) // PackInfo, PackPos 0
  h.num(count)
  h.byte(0x09)
  for (const e of entries) h.num(e.packed.length)
  h.byte(0x00)

  h.byte(0x07, 0x0b) // UnpackInfo, Folder
  h.num(count)
  h.byte(0x00)
  for (let i = 0; i < count; i++) h.byte(0x01, 0x03, 0x04, 0x01, 0x08) // Deflate coder
  h.byte(0x0c)
  for (const e of entries) h.num(e.size)
  h.byte(0x0a, 0x01)
  for (const e of entries) h.u32(e.crc)
  h.byte(0x00)

  h.byte(0x08, 0x00, 0x00) // SubStreamsInfo (one per folder), end of streams

  const names = new Writer()
  names.byte(0x00)
  for (const e of entries) {
    for (let i = 0; i < e.name.length; i++) {
      const c = e.name.charCodeAt(i)
      names.byte(c & 0xff, c >> 8)
    }
    names.byte(0, 0)
  }
  h.byte(0x05) // FilesInfo
  h.num(count)
  h.byte(0x11)
  h.num(names.bytes.length)
  for (const b of names.bytes) h.byte(b)
  h.byte(0x00, 0x00)
  const header = h.done()

  const start = new Writer()
  start.u64(packedTotal)
  start.u64(header.length)
  start.u32(crc32(header))
  const startHeader = start.done()

  const sig = new Writer()
  sig.byte(0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c, 0x00, 0x04)
  sig.u32(crc32(startHeader))
  return [sig.done(), startHeader, ...entries.map((e) => e.packed), header]
}
