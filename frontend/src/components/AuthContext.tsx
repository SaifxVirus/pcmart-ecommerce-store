import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api/client'

type User = {
  id: string
  name: string
  email: string
  role: string
  theme?: 'dark' | 'light'
}

type AuthContextValue = {
  user: User | null
  loading: boolean
  refreshMe: () => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.documentElement.dataset.theme = user?.theme || 'dark'
  }, [user])

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('access_token')

    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const res = await api.get('/api/auth/me')
      setUser(res.data || null)
      document.documentElement.dataset.theme = res.data?.theme || 'dark'
    } catch {
      setUser(null)
      localStorage.removeItem('accessToken')
      localStorage.removeItem('access_token')
      document.documentElement.dataset.theme = 'dark'
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('access_token')
    setUser(null)
    document.documentElement.dataset.theme = 'dark'
  }, [])

  useEffect(() => {
    void refreshMe()
  }, [refreshMe])

  const value = useMemo(
    () => ({ user, loading, refreshMe, logout }),
    [user, loading, refreshMe, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
