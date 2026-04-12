import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Box } from '@mui/material'
import { createDeviceModel, updateDeviceModel, type DeviceModel, type CreateDeviceModelBody, type UpdateDeviceModelBody } from '../api/deviceModels'
import { extractFieldErrors, formatErrorMessage, type FieldErrorMap } from '../utils/errorFormatter'
import { trimValue } from '../application/forms/normalizeForm'
import { useFormErrors, hasRenderableFieldErrors } from '../application/forms/useFormErrors'
import { validateRequiredFields } from '../application/forms/validators'

type Props = {
  mode: 'create' | 'edit'
  deviceModel?: DeviceModel
  onClose: () => void
}

export function DeviceModelModal({ mode, deviceModel, onClose }: Props) {
  const deviceModelFieldNames = ['name']
  const queryClient = useQueryClient()
  const [name, setName] = useState(deviceModel?.name ?? '')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({})
  const { resetFieldErrors, replaceFieldErrors, clearFieldErrorByName } = useFormErrors(setFieldErrors)

  const createMutation = useMutation({
    mutationFn: (body: CreateDeviceModelBody) => createDeviceModel(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deviceModels'] })
      onClose()
    },
    onError: (mutationError) => {
      const errors = extractFieldErrors(mutationError, deviceModelFieldNames)
      const hasFieldErrors = hasRenderableFieldErrors(errors, deviceModelFieldNames)
      replaceFieldErrors(errors)
      setError(hasFieldErrors ? null : formatErrorMessage(mutationError, 'Failed to create model.'))
    },
  })

  const updateMutation = useMutation({
    mutationFn: (body: UpdateDeviceModelBody) => updateDeviceModel(deviceModel!.id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deviceModels'] })
      onClose()
    },
    onError: (mutationError) => {
      const errors = extractFieldErrors(mutationError, deviceModelFieldNames)
      const hasFieldErrors = hasRenderableFieldErrors(errors, deviceModelFieldNames)
      replaceFieldErrors(errors)
      setError(hasFieldErrors ? null : formatErrorMessage(mutationError, 'Failed to update model.'))
    },
  })

  function handleSubmit() {
    setError(null)
    resetFieldErrors()
    const requiredErrors = validateRequiredFields([
      { field: 'name', value: name, message: 'Name is required', trim: true },
    ])

    if (requiredErrors.name) {
      replaceFieldErrors(requiredErrors)
      setError('Fill in required fields')
      return
    }

    const trimmedName = trimValue(name)

    if (trimmedName.length > 100) {
      setFieldErrors({ name: 'Name cannot exceed 100 characters' })
      setError('Please verify your input')
      return
    }

    if (mode === 'create') {
      createMutation.mutate({ name: trimmedName })
      return
    }

    updateMutation.mutate({ name: trimmedName })
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{mode === 'create' ? 'Add model' : 'Edit model'}</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 1 }}>
          <TextField
            autoFocus
            margin="dense"
            label="Model name"
            type="text"
            fullWidth
            variant="outlined"
            value={name}
            onChange={e => {
              if (fieldErrors.name) {
                clearFieldErrorByName('name')
              }
              setName(e.target.value)
            }}
            helperText={fieldErrors.name ?? `${name.length}/100`}
            error={!!fieldErrors.name}
            inputProps={{ maxLength: 100 }}
          />
          {error && <Box sx={{ color: 'error.main', mt: 1, fontSize: '0.875rem' }}>{error}</Box>}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isPending}>Cancel</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={isPending}>{isPending ? 'Saving...' : 'Save'}</Button>
      </DialogActions>
    </Dialog>
  )
}
