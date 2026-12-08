import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sessionExpired, setSessionExpired] = useState(false)

  const refreshUser = useCallback(async () => {
    try {
      await api.get('/auth/csrf/')
      const res = await api.get('/auth/me/')
      if (!res.data?.user) {
        setUser(null)
      } else {
        setUser(res.data.user)
        setSessionExpired(false)
      }
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
    const handleExpired = () => {
      setUser((prev) => {
        if (prev) setSessionExpired(true)
        return null
      })
    }
    window.addEventListener('agrimarket:session-expired', handleExpired)
    return () => window.removeEventListener('agrimarket:session-expired', handleExpired)
  }, [refreshUser])

  const login = async (email, password) => {
    await api.get('/auth/csrf/')
    const res = await api.post('/auth/login/', { email, password })
    setUser(res.data.user)
    setSessionExpired(false)
    return res.data.user
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout/')
    } finally {
      setUser(null)
    }
  }

  const hasPermission = (code) => {
    if (!user) return false
    if (user.primary_role === 'super_admin') return true
    return user.permissions?.includes(code) || false
  }

  const hasModule = (moduleName) => {
    if (!user) return false
    return user.modules?.includes(moduleName) || false
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionExpired,
        setSessionExpired,
        login,
        logout,
        refreshUser,
        hasPermission,
        hasModule,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
