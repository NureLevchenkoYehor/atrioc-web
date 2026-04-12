import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material'
import { deleteProfile, getCurrentProfile, updateProfile, type UpdateProfileBody } from '../api/profiles'
import { useAuth } from '../auth/useAuth'
import { extractFieldErrors, formatErrorMessage, type FieldErrorMap } from '../utils/errorFormatter'
import { invalidateProfilesListAndMe } from '../application/cachePolicy'
import { profileKeys } from '../application/queryKeys'

const profileFieldNames = ['name', 'surname', 'email', 'phone']

type ProfileForm = {
  name: string
  surname: string
  email: string
  phone: string
}

function toFormState(profile: {
  name?: string
  surname?: string
  email?: string
  phone?: string
}): ProfileForm {
  return {
    name: profile.name ?? '',
    surname: profile.surname ?? '',
    email: profile.email ?? '',
    phone: profile.phone ?? '',
  }
}

function SummaryRow({ label, value }: { label: string, value?: string }) {
  return (
    <Box sx={{ py: 1.25, borderBottom: '1px solid', borderColor: 'divider' }}>
      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
        {label}
      </Typography>
      <Typography variant="body1">{value?.trim() ? value : '—'}</Typography>
    </Box>
  )
}

export function MyProfilePage() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  const [form, setForm] = useState<ProfileForm>({ name: '', surname: '', email: '', phone: '' })
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({})

  const profileQuery = useQuery({
    queryKey: profileKeys.me(),
    queryFn: getCurrentProfile,
    staleTime: 30_000,
  })

  const updateMutation = useMutation({
    mutationFn: (body: UpdateProfileBody) => {
      if (!profileQuery.data?.id) {
        throw new Error('Profile id is missing')
      }
      return updateProfile(profileQuery.data.id, body)
    },
    onSuccess: async () => {
      setSuccessMessage('Profile updated')
      setIsEditOpen(false)
      await invalidateProfilesListAndMe(queryClient)
    },
    onError: mutationError => {
      const errors = extractFieldErrors(mutationError, profileFieldNames)
      const hasRenderableFieldErrors = profileFieldNames.some(field => !!errors[field])
      setFieldErrors(errors)
      setError(hasRenderableFieldErrors ? null : formatErrorMessage(mutationError, 'Failed to update profile'))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProfile(id),
    onSuccess: () => {
      auth.logout()
    },
    onError: mutationError => {
      setError(formatErrorMessage(mutationError, 'Failed to delete profile'))
    },
  })

  if (profileQuery.isLoading) {
    return (
      <Box sx={{ p: 4 }}>
        <CircularProgress />
      </Box>
    )
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error">Failed to load your profile</Alert>
      </Box>
    )
  }

  const sourceProfile = profileQuery.data
  const currentForm = form
  const isSuperadmin = sourceProfile.role === 'superadmin'

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    if (fieldErrors[name]) {
      setFieldErrors(prev => {
        const next = { ...prev }
        delete next[name]
        return next
      })
    }
    setError(null)
    setSuccessMessage(null)
    setForm(prev => ({ ...prev, [name]: value }))
  }

  function handleOpenEdit() {
    setError(null)
    setSuccessMessage(null)
    setFieldErrors({})
    setForm(toFormState(sourceProfile))
    setIsEditOpen(true)
  }

  function handleSubmit() {
    setError(null)
    setSuccessMessage(null)
    setFieldErrors({})

    const trimmedName = currentForm.name.trim()
    const trimmedSurname = currentForm.surname.trim()
    const trimmedEmail = currentForm.email.trim()
    const trimmedPhone = currentForm.phone.trim()

    updateMutation.mutate({
      name: trimmedName || undefined,
      surname: trimmedSurname || undefined,
      email: trimmedEmail || undefined,
      phone: trimmedPhone || undefined,
    })
  }

  function handleDelete() {
    if (isSuperadmin) return
    setError(null)
    setSuccessMessage(null)
    deleteMutation.mutate(sourceProfile.id)
  }

  return (
    <Box sx={{ p: 3, maxWidth: 720 }}>
      <Typography variant="h4" gutterBottom>
        My profile
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
        Your account details
      </Typography>

      <Stack spacing={2}>
        <Box sx={{ px: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper' }}>
          <SummaryRow label="Login" value={sourceProfile.login} />
          <SummaryRow label="Role" value={sourceProfile.role} />
          <SummaryRow label="Name" value={sourceProfile.name} />
          <SummaryRow label="Surname" value={sourceProfile.surname} />
          <SummaryRow label="Email" value={sourceProfile.email} />
          <Box sx={{ py: 1.25 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
              Phone
            </Typography>
            <Typography variant="body1">{sourceProfile.phone?.trim() ? sourceProfile.phone : '—'}</Typography>
          </Box>
        </Box>

        {error && <Alert severity="error">{error}</Alert>}
        {successMessage && <Alert severity="success">{successMessage}</Alert>}

        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={handleOpenEdit}>
            Edit profile
          </Button>
          <Button variant="outlined" onClick={auth.logout}>
            Log Out
          </Button>
          <Button variant="outlined" color="error" disabled={isSuperadmin || deleteMutation.isPending} onClick={() => setIsDeleteOpen(true)}>
            Delete profile
          </Button>
        </Stack>
        {isSuperadmin && <Typography variant="caption" sx={{ color: 'text.secondary' }}>Superadmin profile cannot be deleted.</Typography>}
      </Stack>

      <Dialog open={isEditOpen} onClose={() => setIsEditOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Edit profile</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Name"
              name="name"
              value={currentForm.name}
              onChange={handleChange}
              error={!!fieldErrors.name}
              helperText={fieldErrors.name}
              fullWidth
            />
            <TextField
              label="Surname"
              name="surname"
              value={currentForm.surname}
              onChange={handleChange}
              error={!!fieldErrors.surname}
              helperText={fieldErrors.surname}
              fullWidth
            />
            <TextField
              label="Email"
              name="email"
              value={currentForm.email}
              onChange={handleChange}
              error={!!fieldErrors.email}
              helperText={fieldErrors.email}
              fullWidth
            />
            <TextField
              label="Phone"
              name="phone"
              value={currentForm.phone}
              onChange={handleChange}
              error={!!fieldErrors.phone}
              helperText={fieldErrors.phone}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsEditOpen(false)} disabled={updateMutation.isPending}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'Saving...' : 'Save changes'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Delete profile</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Alert severity="warning">
              You are about to delete your own account. This action cannot be undone. If confirmed, you will be logged out immediately.
            </Alert>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsDeleteOpen(false)} disabled={deleteMutation.isPending}>Cancel</Button>
          <Button
            onClick={handleDelete}
            variant="contained"
            color="error"
            disabled={isSuperadmin || deleteMutation.isPending}
          >
            {deleteMutation.isPending ? 'Deleting...' : 'Delete account'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
