export function trimValue(value: string | null | undefined): string {
  return (value ?? '').trim()
}

export function toOptionalTrimmed(value: string | null | undefined): string | undefined {
  const trimmed = trimValue(value)
  return trimmed || undefined
}

export function normalizeOptionalTrimmedFields<T extends Record<string, string | null | undefined>>(
  fields: T,
): { [K in keyof T]: string | undefined } {
  const normalized = {} as { [K in keyof T]: string | undefined }

  for (const key of Object.keys(fields) as Array<keyof T>) {
    normalized[key] = toOptionalTrimmed(fields[key])
  }

  return normalized
}