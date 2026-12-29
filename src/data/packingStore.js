// Submitted .pck text for accepted records. IndexedDB holds far more than
// localStorage; each record in recordsStore keeps only a `packingId`.

const DB = 'packomania.demo.packings'
const STORE = 'pck'

function run(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1)
    open.onupgradeneeded = () => open.result.createObjectStore(STORE)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction(STORE, mode)
      const req = action(tx.objectStore(STORE))
      tx.oncomplete = () => {
        db.close()
        resolve(req.result)
      }
      tx.onabort = tx.onerror = () => {
        db.close()
        reject(tx.error || new Error('Browser storage failed'))
      }
    }
  })
}

export async function savePacking(text) {
  const id = `pck_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
  await run('readwrite', (s) => s.put(text, id))
  return id
}

export async function loadPacking(id) {
  if (!id) return null
  return (await run('readonly', (s) => s.get(id))) ?? null
}

export const deletePacking = (id) => (id ? run('readwrite', (s) => s.delete(id)) : Promise.resolve())
export const clearPackings = () => run('readwrite', (s) => s.clear())
