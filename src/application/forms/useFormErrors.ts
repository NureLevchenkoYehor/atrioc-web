import type { Dispatch, SetStateAction } from 'react'
import type { FieldErrorMap } from '../../utils/errorFormatter'

export function clearFieldError(errors: FieldErrorMap, fieldName: string): FieldErrorMap {
  if (!errors[fieldName]) {
    return errors
  }

  const next = { ...errors }
  delete next[fieldName]
  return next
}

export function mergeFieldErrors(current: FieldErrorMap, incoming: FieldErrorMap): FieldErrorMap {
  return { ...current, ...incoming }
}

export function hasRenderableFieldErrors(errors: FieldErrorMap, fieldNames: string[]): boolean {
  return fieldNames.some(field => !!errors[field])
}

export function useFormErrors(setFieldErrors: Dispatch<SetStateAction<FieldErrorMap>>) {
  function resetFieldErrors() {
    setFieldErrors({})
  }

  function replaceFieldErrors(errors: FieldErrorMap) {
    setFieldErrors(errors)
  }

  function mergeIntoFieldErrors(errors: FieldErrorMap) {
    setFieldErrors(prev => mergeFieldErrors(prev, errors))
  }

  function clearFieldErrorByName(fieldName: string) {
    setFieldErrors(prev => clearFieldError(prev, fieldName))
  }

  return {
    resetFieldErrors,
    replaceFieldErrors,
    mergeIntoFieldErrors,
    clearFieldErrorByName,
  }
}