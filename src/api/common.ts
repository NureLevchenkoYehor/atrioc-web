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
  details?: Array<{
    path?: string[] | string
    message: string
    code?: string
  }>
}

export class ApiError extends Error {
  status: number
  code?: string
  details?: ApiErrorBody['details']

  constructor(status: number, body?: ApiErrorBody) {
    super(body?.message ?? `HTTP ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.code = body?.code
    this.details = body?.details
  }
}
