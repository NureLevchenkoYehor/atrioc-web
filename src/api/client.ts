import { ApiError, type ApiErrorBody } from './common'
import { REQUEST_TIMEOUT_MS } from '../config/appConfig'

const BASE_URL = import.meta.env.VITE_API_URL ?? ''
const TOKEN_STORAGE_KEY = 'atrioc.accessToken'

export const UNAUTHORIZED_EVENT = 'atrioc:unauthorized'

function getToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

function setToken(token: string | null) {
  if (!token) {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    return
  }
  localStorage.setItem(TOKEN_STORAGE_KEY, token)
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  const token = getToken()
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers,
      signal: options.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(0, { code: 'NETWORK_TIMEOUT', message: 'Request timed out' })
    }

    throw new ApiError(0, { code: 'NETWORK_ERROR', message: 'Network error' })
  }

  if (!response.ok) {
    let body: ApiErrorBody | undefined
    try {
      body = await response.json() as ApiErrorBody
    } catch {
      body = undefined
    }

    if (response.status === 401 || response.status === 403) {
      setToken(null)
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }

    throw new ApiError(response.status, body)
  }

  if (response.status === 204) {
    return undefined as T
  }

  try {
    return await response.json() as T
  } catch {
    throw new ApiError(response.status, {
      code: 'INVALID_RESPONSE',
      message: 'Server returned invalid JSON',
    })
  }
}

export const api = {
  get: <T>(path: string, options?: RequestInit) => request<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body: unknown, options?: RequestInit) => request<T>(path, { ...options, method: 'POST', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown, options?: RequestInit) => request<T>(path, { ...options, method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string, options?: RequestInit) => request<T>(path, { ...options, method: 'DELETE' }),
  setToken,
  getToken,
}
