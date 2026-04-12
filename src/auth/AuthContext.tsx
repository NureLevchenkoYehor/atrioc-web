import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { login as loginRequest } from '../api/auth'
import { UNAUTHORIZED_EVENT, getToken, setToken } from '../application/auth/sessionStore'
import { AuthContext, type AuthContextValue } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [token, setTokenState] = useState<string | null>(() => getToken())

  useEffect(() => {
    const handleUnauthorized = () => {
      queryClient.clear()
      setTokenState(null)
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
      setTokenState(result.accessToken)
    },
    logout: () => {
      queryClient.clear()
      setToken(null)
      setTokenState(null)
    },
  }), [queryClient, token])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
