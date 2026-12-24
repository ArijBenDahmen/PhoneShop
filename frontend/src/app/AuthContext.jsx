import { createContext, useContext, useMemo, useState } from 'react'
import { getSession, login as loginRequest, logout as logoutRequest } from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getSession())

  const value = useMemo(
    () => ({
      user: session?.user || null,
      isAuthenticated: Boolean(session?.token),
      async login(name, password) {
        const next = await loginRequest(name, password)
        setSession(next)
        return next
      },
      logout() {
        logoutRequest()
        setSession(null)
      },
      updateUser(patch) {
        setSession((current) => {
          if (!current) return current
          const next = { ...current, user: { ...current.user, ...patch } }
          localStorage.setItem('phoneshop.session', JSON.stringify(next))
          return next
        })
      },
    }),
    [session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
