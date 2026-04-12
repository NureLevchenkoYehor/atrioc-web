export type PaginationMeta = {
  total: number
  skip: number
  take: number
}

export type PaginatedResponse<T> = {
  data: T[]
  meta: PaginationMeta
}

export type ApiErrorBody = {
  code: string
  message: string
  businessCode?: string
  category?: ApiErrorCategory
  requestId?: string
  traceId?: string
  details?: Array<{
    path?: string[] | string
    message: string
    code?: string
  }>
}

export type ApiErrorCategory = 'network' | 'auth' | 'validation' | 'server' | 'client' | 'unknown'

export class ApiError extends Error {
  status: number
  code?: string
  businessCode?: string
  category: ApiErrorCategory
  requestId?: string
  traceId?: string
  details?: ApiErrorBody['details']

  constructor(status: number, body?: ApiErrorBody) {
    super(body?.message ?? `HTTP ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.code = body?.code
    this.businessCode = body?.businessCode
    this.category = body?.category ?? 'unknown'
    this.requestId = body?.requestId
    this.traceId = body?.traceId
    this.details = body?.details
  }
}
