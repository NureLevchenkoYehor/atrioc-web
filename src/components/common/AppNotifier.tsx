import { useEffect, useState } from 'react'
import { Alert, Snackbar } from '@mui/material'
import type { AppError } from '../../application/errors/errorMapper'

type AppNotification = {
  id: number
  message: string
  severity: 'error' | 'warning' | 'info' | 'success'
}

type AppErrorEventPayload = {
  error: AppError
}

const APP_ERROR_EVENT = 'atrioc:app-error'

export function notifyAppError(error: AppError) {
  window.dispatchEvent(new CustomEvent<AppErrorEventPayload>(APP_ERROR_EVENT, { detail: { error } }))
}

function toSeverity(error: AppError): AppNotification['severity'] {
  if (error.category === 'validation') {
    return 'warning'
  }

  return 'error'
}

export function AppNotifier() {
  const [notification, setNotification] = useState<AppNotification | null>(null)

  useEffect(() => {
    const handleError = (event: Event) => {
      const customEvent = event as CustomEvent<AppErrorEventPayload>
      const appError = customEvent.detail?.error
      if (!appError) {
        return
      }

      setNotification({
        id: Date.now(),
        message: appError.message,
        severity: toSeverity(appError),
      })
    }

    window.addEventListener(APP_ERROR_EVENT, handleError)

    return () => {
      window.removeEventListener(APP_ERROR_EVENT, handleError)
    }
  }, [])

  return (
    <Snackbar
      key={notification?.id}
      open={Boolean(notification)}
      autoHideDuration={4500}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      onClose={() => setNotification(null)}
    >
      <Alert onClose={() => setNotification(null)} severity={notification?.severity ?? 'error'} variant="filled" sx={{ width: '100%' }}>
        {notification?.message ?? ''}
      </Alert>
    </Snackbar>
  )
}
