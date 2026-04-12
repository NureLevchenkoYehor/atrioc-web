import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, UNAUTHORIZED_EVENT } from '../api/client'
import { login as loginRequest } from '../api/auth'
import { AuthContext, type AuthContextValue } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [token, setToken] = useState<string | null>(() => api.getToken())

  useEffect(() => {
    api.setToken(token)
  }, [token])

  useEffect(() => {
    const handleUnauthorized = () => {
      queryClient.clear()
      setToken(null)
    }
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    }
  }, [queryClient])

  const value = useMemo<AuthContextValue>(() => ({
    token,
    isAuthenticated: token !== null,
    login: async (login, password) => {
      const result = await loginRequest({ login, password })
      queryClient.clear()
      setToken(result.accessToken)
    },
    logout: () => {
      queryClient.clear()
      setToken(null)
    },
  }), [queryClient, token])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
