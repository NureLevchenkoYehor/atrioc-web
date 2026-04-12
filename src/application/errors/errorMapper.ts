import { ApiError, type ApiErrorCategory } from '../../api/common'

export type AppError = {
  message: string
  status?: number
  code?: string
  businessCode?: string
  category: ApiErrorCategory
  requestId?: string
  traceId?: string
  details?: Array<{
    path?: string[] | string
    message: string
    code?: string
  }>
}

function categorizeApiError(error: ApiError): ApiErrorCategory {
  if (error.category && error.category !== 'unknown') {
    return error.category
  }

  if (error.status === 0) {
    return 'network'
  }

  if (error.status === 401 || error.status === 403) {
    return 'auth'
  }

  if (error.status === 400 || error.status === 422) {
    return 'validation'
  }

  if (error.status >= 500) {
    return 'server'
  }

  if (error.status >= 400) {
    return 'client'
  }

  return 'unknown'
}

export function mapToAppError(error: unknown): AppError {
  if (error instanceof ApiError) {
    return {
      message: error.message,
      status: error.status,
      code: error.code,
      businessCode: error.businessCode,
      category: categorizeApiError(error),
      requestId: error.requestId,
      traceId: error.traceId,
      details: error.details,
    }
  }

  if (error instanceof Error) {
    return {
      message: error.message,
      category: 'unknown',
    }
  }

  return {
    message: 'Something went wrong. Please try again.',
    category: 'unknown',
  }
}
