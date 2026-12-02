import { createContext, useContext, useMemo, useState, useEffect } from 'react'
import { DEMO_USERS, authenticate } from './demoUsers.js'

const STORAGE_KEY = 'packomania.demo.session'
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return DEMO_USERS.visitor
      const parsed = JSON.parse(raw)
      return DEMO_USERS[parsed.id] || DEMO_USERS.visitor
    } catch {
      return DEMO_USERS.visitor
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: user.id }))
  }, [user])

  const value = useMemo(
    () => ({
      user,
      role: user.role,
      isVisitor: user.role === 'visitor',
      isUser: user.role === 'user',
      isManager: user.role === 'manager',
      demoUsers: DEMO_USERS,
      login: (email, password) => {
        const res = authenticate(email, password)
        if (res.ok) setUser(res.user)
        return res
      },
      switchDemo: (id) => {
        const next = DEMO_USERS[id]
        if (next) setUser(next)
      },
      logout: () => setUser(DEMO_USERS.visitor),
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth requires AuthProvider')
  return ctx
}
