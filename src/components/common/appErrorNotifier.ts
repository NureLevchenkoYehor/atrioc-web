import type { AppError } from '../../application/errors/errorMapper'

export type AppErrorEventPayload = {
  error: AppError
}

export const APP_ERROR_EVENT = 'atrioc:app-error'

export function notifyAppError(error: AppError) {
  window.dispatchEvent(new CustomEvent<AppErrorEventPayload>(APP_ERROR_EVENT, { detail: { error } }))
}
