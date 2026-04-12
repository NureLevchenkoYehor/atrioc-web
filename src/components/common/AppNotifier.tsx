import { useEffect, useState } from 'react'
import { Alert, Snackbar } from '@mui/material'
import type { AppError } from '../../application/errors/errorMapper'
import { APP_ERROR_EVENT, type AppErrorEventPayload } from './appErrorNotifier'

type AppNotification = {
  id: number
  message: string
  severity: 'error' | 'warning' | 'info' | 'success'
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
