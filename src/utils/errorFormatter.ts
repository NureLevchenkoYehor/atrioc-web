import { ApiError } from '../api/common'

const PATH_SEGMENTS_TO_IGNORE = new Set(['body', 'query', 'params', 'dto', 'data', 'input'])

export type FieldErrorMap = Record<string, string>

function normalizePathSegments(path?: unknown): string[] {
  if (!path) {
    return []
  }

  if (Array.isArray(path)) {
    return path
      .filter((segment): segment is string => typeof segment === 'string')
      .flatMap(segment => segment.split(/[.\[\]]+/g))
      .map(segment => segment.trim())
      .filter(Boolean)
  }

  if (typeof path === 'string') {
    return path
      .split(/[.\[\]]+/g)
      .map(segment => segment.trim())
      .filter(Boolean)
  }

  return []
}

function toFieldName(path?: unknown, allowedFields?: Set<string>): string | null {
  const normalizedSegments = normalizePathSegments(path)
  if (!normalizedSegments.length) {
    return null
  }

  if (allowedFields?.size) {
    for (const segment of normalizedSegments) {
      if (!segment || PATH_SEGMENTS_TO_IGNORE.has(segment)) {
        continue
      }

      if (allowedFields.has(segment)) {
        return segment
      }
    }

    return null
  }

  for (let i = normalizedSegments.length - 1; i >= 0; i -= 1) {
    const segment = normalizedSegments[i]
    if (!segment || PATH_SEGMENTS_TO_IGNORE.has(segment)) {
      continue
    }
    return segment
  }

  return null
}

export function extractFieldErrors(error: unknown, knownFields?: string[]): FieldErrorMap {
  if (!(error instanceof ApiError) || !error.details?.length) {
    return {}
  }

  const allowedFields = knownFields?.length ? new Set(knownFields) : undefined

  return error.details.reduce<FieldErrorMap>((acc, detail) => {
    const fieldName = toFieldName(detail.path, allowedFields)
    if (!fieldName || !detail.message || acc[fieldName]) {
      return acc
    }

    acc[fieldName] = detail.message
    return acc
  }, {})
}

export function isRetriableError(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.status === 0 || error.status >= 500
  }

  return true
}

export function formatErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof ApiError) {
    if (error.code === 'INVALID_CREDENTIALS' || error.status === 401) {
      return 'Invalid credentials. Please check your login and password.'
    }

    if (error.code === 'NETWORK_TIMEOUT') {
      return 'Request timed out. Please try again.'
    }

    if (error.status === 0) {
      return 'Network error. Please check your connection and try again.'
    }

    if (error.status >= 500) {
      return 'Server error. Please try again later.'
    }

    if (error.details?.length) {
      return error.details[0].message
    }

    if (error.message) {
      return error.message
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return fallback
}
