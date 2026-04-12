import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Alert, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material'
import { useAuth } from '../auth/useAuth'
import { formatErrorMessage } from '../utils/errorFormatter'

export function LoginPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: Location } | null)?.from?.pathname ?? '/admin/devices'

  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      await auth.login(login.trim(), password.trim())
      navigate(from, { replace: true })
    } catch (error) {
      setError(formatErrorMessage(error, 'Unable to sign in. Please try again.'))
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
          <TextField label="Login" value={login} onChange={e => setLogin(e.target.value)} autoComplete="username" required={true} />
          <TextField label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required={true} />
          <Button type="submit" variant="contained" disabled={isSubmitting}>{isSubmitting ? 'Signing in...' : 'Sign in'}</Button>
        </Stack>
      </Paper>
    </Box>
  )
}
