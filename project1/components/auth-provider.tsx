'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api, type LoginResponse, type User } from '@/lib/api'

type Session = { token: string; user: User; expiresAt: number }
type AuthContextValue = { session: Session | null; login: (email: string, password: string) => Promise<void>; logout: () => void }
const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const router = useRouter()
  const logout = useCallback(() => { setSession(null); router.replace('/login') }, [router])
  useEffect(() => {
    if (!session) return
    const timeout = window.setTimeout(logout, Math.max(0, session.expiresAt - Date.now()))
    return () => window.clearTimeout(timeout)
  }, [session, logout])
  const login = async (email: string, password: string) => {
    const result = await api<LoginResponse>('/login', { method: 'POST', body: { email, password } })
    const user = await api<User>('/auth/me', { token: result.access_token })
    let expiresAt = Date.now() + 60 * 60 * 1000
    try {
      const part = result.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
      const payload = JSON.parse(atob(part)) as { exp?: number }
      if (typeof payload.exp === 'number') expiresAt = payload.exp * 1000
    } catch { /* The backend validates the token; the fallback only controls local session lifetime. */ }
    setSession({ token: result.access_token, user, expiresAt })
  }
  return <AuthContext.Provider value={{ session, login, logout }}>{children}</AuthContext.Provider>
}
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error('AuthProvider is missing'); return value }
