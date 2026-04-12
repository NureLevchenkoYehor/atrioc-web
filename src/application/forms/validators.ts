import type { FieldErrorMap } from '../../utils/errorFormatter'

type RequiredFieldSpec = {
  field: string
  value: string | null | undefined
  message: string
  trim?: boolean
}

function isMissing(value: string | null | undefined, trim?: boolean): boolean {
  if (typeof value !== 'string') {
    return true
  }

  return trim ? !value.trim() : !value
}

export function validateRequiredFields(requiredFields: RequiredFieldSpec[]): FieldErrorMap {
  return requiredFields.reduce<FieldErrorMap>((acc, spec) => {
    if (isMissing(spec.value, spec.trim)) {
      acc[spec.field] = spec.message
    }

    return acc
  }, {})
}