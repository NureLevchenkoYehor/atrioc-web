import { ApiError, type ApiErrorBody, type ApiErrorCategory } from './common'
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

function getHeaderValue(headers: Headers, names: string[]): string | undefined {
  for (const name of names) {
    const value = headers.get(name)
    if (value) {
      return value
    }
  }

  return undefined
}

function pickStringFromUnknownRecord(source: unknown, keys: string[]): string | undefined {
  if (!source || typeof source !== 'object') {
    return undefined
  }

  const record = source as Record<string, unknown>
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) {
      return value
    }
  }

  return undefined
}

function detectCategory(status: number): ApiErrorCategory {
  if (status === 0) {
    return 'network'
  }

  if (status === 401 || status === 403) {
    return 'auth'
  }

  if (status === 400 || status === 422) {
    return 'validation'
  }

  if (status >= 500) {
    return 'server'
  }

  if (status >= 400) {
    return 'client'
  }

  return 'unknown'
}

function normalizeErrorBody(status: number, rawBody: unknown, headers?: Headers): ApiErrorBody {
  const bodyMessage = pickStringFromUnknownRecord(rawBody, ['message', 'error', 'title'])
  const bodyCode = pickStringFromUnknownRecord(rawBody, ['code'])
  const bodyBusinessCode = pickStringFromUnknownRecord(rawBody, ['businessCode', 'business_code', 'errorCode'])
  const bodyCategory = pickStringFromUnknownRecord(rawBody, ['category']) as ApiErrorCategory | undefined

  const bodyRequestId = pickStringFromUnknownRecord(rawBody, ['requestId', 'request_id'])
  const bodyTraceId = pickStringFromUnknownRecord(rawBody, ['traceId', 'trace_id'])

  const requestId = bodyRequestId
    ?? getHeaderValue(headers ?? new Headers(), ['x-request-id', 'request-id'])
  const traceId = bodyTraceId
    ?? getHeaderValue(headers ?? new Headers(), ['x-trace-id', 'trace-id', 'x-correlation-id'])

  const record = rawBody && typeof rawBody === 'object' ? rawBody as Record<string, unknown> : undefined
  const details = Array.isArray(record?.details)
    ? record.details as ApiErrorBody['details']
    : undefined

  return {
    code: bodyCode ?? 'HTTP_ERROR',
    businessCode: bodyBusinessCode,
    category: bodyCategory ?? detectCategory(status),
    message: bodyMessage ?? `HTTP ${status}`,
    requestId,
    traceId,
    details,
  }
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
      throw new ApiError(0, {
        code: 'NETWORK_TIMEOUT',
        businessCode: 'NETWORK_TIMEOUT',
        category: 'network',
        message: 'Request timed out',
      })
    }

    throw new ApiError(0, {
      code: 'NETWORK_ERROR',
      businessCode: 'NETWORK_ERROR',
      category: 'network',
      message: 'Network error',
    })
  }

  if (!response.ok) {
    let rawBody: unknown
    try {
      rawBody = await response.json()
    } catch {
      rawBody = undefined
    }

    if (response.status === 401 || response.status === 403) {
      setToken(null)
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }

    throw new ApiError(response.status, normalizeErrorBody(response.status, rawBody, response.headers))
  }

  if (response.status === 204) {
    return undefined as T
  }

  try {
    return await response.json() as T
  } catch {
    throw new ApiError(response.status, {
      code: 'INVALID_RESPONSE',
      businessCode: 'INVALID_RESPONSE',
      category: 'server',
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
