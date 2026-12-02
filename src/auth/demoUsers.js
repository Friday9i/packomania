/** Demo-only accounts — clearly labeled in the UI. No real auth. */
export const DEMO_USERS = {
  visitor: {
    id: 'visitor',
    role: 'visitor',
    label: 'Visitor',
    name: 'Visitor',
    email: null,
    password: null,
    description: 'Catalogue only — browse home & CCI.',
  },
  user: {
    id: 'user',
    role: 'user',
    label: 'User',
    name: 'Demo Submitter',
    email: 'user@demo',
    password: 'demo',
    description: 'Upload .pck / zip for circles-in-a-circle; see your submissions.',
  },
  manager: {
    id: 'manager',
    role: 'manager',
    label: 'Manager (Eckard)',
    name: 'Eckard Specht',
    email: 'eckard@demo',
    password: 'demo',
    description: 'Queue overview, auto accept/reject outcomes, hold notes.',
  },
}

export function authenticate(email, password) {
  const normalized = String(email || '').trim().toLowerCase()
  const user = Object.values(DEMO_USERS).find((u) => u.email && u.email === normalized)
  if (!user) return { ok: false, error: 'Unknown demo account.' }
  if (user.password !== password) return { ok: false, error: 'Wrong password (demo password is “demo”).' }
  return { ok: true, user }
}
