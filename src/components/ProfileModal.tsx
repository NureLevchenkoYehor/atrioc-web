import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Box, Stack } from '@mui/material'
import { createProfile, updateProfile, type Profile, type CreateProfileBody, type UpdateProfileBody } from '../api/profiles'
import { extractFieldErrors, formatErrorMessage, type FieldErrorMap } from '../utils/errorFormatter'
import { invalidateProfilesList } from '../application/cachePolicy'

type Props = {
  mode: 'create' | 'edit'
  profile?: Profile
  onClose: () => void
}

export function ProfileModal({ mode, profile, onClose }: Props) {
  const profileFieldNames = ['login', 'password', 'name', 'surname', 'email', 'phone']
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    login: profile?.login ?? '',
    password: '',
    name: profile?.name ?? '',
    surname: profile?.surname ?? '',
    email: profile?.email ?? '',
    phone: profile?.phone ?? '',
  })
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({})

  const createMutation = useMutation({
    mutationFn: (body: CreateProfileBody) => createProfile(body),
    onSuccess: () => {
      void invalidateProfilesList(queryClient)
      onClose()
    },
    onError: (mutationError) => {
      const errors = extractFieldErrors(mutationError, profileFieldNames)
      const hasRenderableFieldErrors = profileFieldNames.some(field => !!errors[field])
      setFieldErrors(errors)
      setError(hasRenderableFieldErrors ? null : formatErrorMessage(mutationError, 'Failed to create profile'))
    },
  })

  const updateMutation = useMutation({
    mutationFn: (body: UpdateProfileBody) => updateProfile(profile!.id, body),
    onSuccess: () => {
      void invalidateProfilesList(queryClient)
      onClose()
    },
    onError: (mutationError) => {
      const errors = extractFieldErrors(mutationError, profileFieldNames)
      const hasRenderableFieldErrors = profileFieldNames.some(field => !!errors[field])
      setFieldErrors(errors)
      setError(hasRenderableFieldErrors ? null : formatErrorMessage(mutationError, 'Failed to update profile'))
    },
  })

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (fieldErrors[e.target.name]) {
      setFieldErrors(prev => {
        const next = { ...prev }
        delete next[e.target.name]
        return next
      })
    }
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function handleSubmit() {
    setError(null)
    setFieldErrors({})

    const trimmedLogin = form.login.trim()
    const trimmedPassword = form.password.trim()
    const trimmedName = form.name.trim()
    const trimmedSurname = form.surname.trim()
    const trimmedEmail = form.email.trim()
    const trimmedPhone = form.phone.trim()

    if (mode === 'create') {
      if (!trimmedLogin || !trimmedPassword) {
        const nextErrors: FieldErrorMap = {}
        if (!trimmedLogin) {
          nextErrors.login = 'Login is required'
        }
        if (!trimmedPassword) {
          nextErrors.password = 'Password is required'
        }
        setFieldErrors(nextErrors)
        setError('Fill in required fields')
        return
      }
      createMutation.mutate({
        login: trimmedLogin,
        password: trimmedPassword,
        name: trimmedName || undefined,
        surname: trimmedSurname || undefined,
        email: trimmedEmail || undefined,
        phone: trimmedPhone || undefined,
      })
      return
    }

    updateMutation.mutate({
      name: trimmedName || undefined,
      surname: trimmedSurname || undefined,
      email: trimmedEmail || undefined,
      phone: trimmedPhone || undefined,
    })
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{mode === 'create' ? 'Create profile' : 'Edit profile'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {mode === 'create' && (
            <>
              <TextField
                label="Login *"
                name="login"
                value={form.login}
                onChange={handleChange}
                fullWidth
                error={!!fieldErrors.login}
                helperText={fieldErrors.login}
              />
              <TextField
                label="Password *"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                fullWidth
                error={!!fieldErrors.password}
                helperText={fieldErrors.password}
              />
            </>
          )}
          <TextField label="Name" name="name" value={form.name} onChange={handleChange} fullWidth error={!!fieldErrors.name} helperText={fieldErrors.name} />
          <TextField label="Surname" name="surname" value={form.surname} onChange={handleChange} fullWidth error={!!fieldErrors.surname} helperText={fieldErrors.surname} />
          <TextField label="Email" name="email" value={form.email} onChange={handleChange} fullWidth error={!!fieldErrors.email} helperText={fieldErrors.email} />
          <TextField label="Phone" name="phone" value={form.phone} onChange={handleChange} fullWidth error={!!fieldErrors.phone} helperText={fieldErrors.phone} />
          {error && <Box sx={{ color: 'error.main', fontSize: '0.875rem' }}>{error}</Box>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isPending}>Cancel</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={isPending}>{isPending ? 'Saving...' : 'Save'}</Button>
      </DialogActions>
    </Dialog>
  )
}
