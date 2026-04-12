const TOKEN_STORAGE_KEY = 'atrioc.accessToken'

export const UNAUTHORIZED_EVENT = 'atrioc:unauthorized'

function getStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null
  }

  return window.localStorage
}

export function getToken(): string | null {
  return getStorage()?.getItem(TOKEN_STORAGE_KEY) ?? null
}

export function setToken(token: string | null): void {
  const storage = getStorage()
  if (!storage) {
    return
  }

  if (!token) {
    storage.removeItem(TOKEN_STORAGE_KEY)
    return
  }

  storage.setItem(TOKEN_STORAGE_KEY, token)
}

export function clearToken(): void {
  setToken(null)
}

export function notifyUnauthorized(): void {
  if (typeof window === 'undefined') {
    return
  }

  window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
}
