import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material'
import { useAuth } from '../auth/useAuth'
import { extractFieldErrors, type FieldErrorMap, formatErrorMessage } from '../utils/errorFormatter'
import { hasRenderableFieldErrors, useFormErrors } from '../application/forms/useFormErrors'

export function LoginPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: Location } | null)?.from?.pathname ?? '/admin/devices'

  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { resetFieldErrors, replaceFieldErrors, clearFieldErrorByName } = useFormErrors(setFieldErrors)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)
    resetFieldErrors()

    const nextFieldErrors: FieldErrorMap = {}
    if (!login.trim()) {
      nextFieldErrors.login = 'Login is required'
    }
    if (!password.trim()) {
      nextFieldErrors.password = 'Password is required'
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      replaceFieldErrors(nextFieldErrors)
      setError('Fill in required fields')
      setIsSubmitting(false)
      return
    }

    try {
      await auth.login(login.trim(), password.trim())
      navigate(from, { replace: true })
    } catch (error) {
      const errors = extractFieldErrors(error, ['login', 'password'])
      const hasFieldErrors = hasRenderableFieldErrors(errors, ['login', 'password'])
      replaceFieldErrors(errors)
      setError(hasFieldErrors ? null : formatErrorMessage(error, 'Unable to sign in. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Box sx={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}>
      <Paper elevation={4} sx={{ width: '100%', maxWidth: 420, p: 4 }}>
        <Stack component="form" spacing={2} onSubmit={handleSubmit}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>Admin login</Typography>
            <Typography variant="body2" color="text.secondary">Use your JWT-backed admin account to unlock management views.</Typography>
          </Box>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Login"
            value={login}
            onChange={e => {
              if (fieldErrors.login) {
                clearFieldErrorByName('login')
              }
              setError(null)
              setLogin(e.target.value)
            }}
            autoComplete="username"
            error={!!fieldErrors.login}
            helperText={fieldErrors.login}
          />
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={e => {
              if (fieldErrors.password) {
                clearFieldErrorByName('password')
              }
              setError(null)
              setPassword(e.target.value)
            }}
            autoComplete="current-password"
            error={!!fieldErrors.password}
            helperText={fieldErrors.password}
          />
          <Button type="submit" variant="contained" disabled={isSubmitting}>{isSubmitting ? 'Signing in...' : 'Sign in'}</Button>
        </Stack>
      </Paper>
    </Box>
  )
}
