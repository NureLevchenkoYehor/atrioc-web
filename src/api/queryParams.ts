export type SearchParamValue = string | number | null | undefined

export function appendIfDefined(params: URLSearchParams, key: string, value: SearchParamValue): void {
  if (value === null || value === undefined || value === '') return
  params.set(key, String(value))
}

export function buildSearchParams(entries: Iterable<readonly [string, SearchParamValue]>): URLSearchParams {
  const params = new URLSearchParams()

  for (const [key, value] of entries) {
    appendIfDefined(params, key, value)
  }

  return params
}

export function toQueryString(params: URLSearchParams): string {
  const queryString = params.toString()
  return queryString ? `?${queryString}` : ''
}