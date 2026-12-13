import { createContext, useContext, useEffect, useState } from 'react'
import { getProfile, login as apiLogin, logoutApi, tokens } from '../services/api.js'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!tokens.get())

  useEffect(() => {
    if (tokens.get()) getProfile().then(setUser).catch(() => tokens.clear()).finally(() => setLoading(false))
    const expired = () => setUser(null)
    window.addEventListener('auth:expired', expired)
    return () => window.removeEventListener('auth:expired', expired)
  }, [])

  const login = async (u, p) => { const profile = await apiLogin(u, p); setUser(profile); return profile }
  const logout = () => { logoutApi(); tokens.clear(); setUser(null) }
  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
}
