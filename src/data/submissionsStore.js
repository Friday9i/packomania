const KEY = 'packomania.demo.submissions'

export function loadSubmissions() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

export function saveSubmissions(list) {
  localStorage.setItem(KEY, JSON.stringify(list))
}

export function addSubmission(entry) {
  const list = loadSubmissions()
  const full = {
    id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    hold: false,
    managerNote: '',
    ...entry,
  }
  list.unshift(full)
  saveSubmissions(list)
  return full
}

export function updateSubmission(id, patch) {
  const list = loadSubmissions()
  const idx = list.findIndex((s) => s.id === id)
  if (idx < 0) return null
  list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() }
  saveSubmissions(list)
  return list[idx]
}

export function clearSubmissions() {
  localStorage.removeItem(KEY)
}
