import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Box, Stack, MenuItem, Typography } from '@mui/material'
import { createDevice, updateDevice, rotateDeviceKey, type DeviceResponseDto, type CreateDeviceBody, type UpdateDeviceBody, type DeviceStatus } from '../api/devices'
import { getDeviceModels } from '../api/deviceModels'
import { extractFieldErrors, formatErrorMessage, type FieldErrorMap } from '../utils/errorFormatter'

type Props = {
  mode: 'create' | 'edit'
  device?: DeviceResponseDto
  onClose: () => void
}

const STATUSES: { value: DeviceStatus; label: string }[] = [
  { value: 'in_stock', label: 'In stock' },
  { value: 'deployed', label: 'Deployed' },
  { value: 'fixing', label: 'Under repair' },
  { value: 'decommissioned', label: 'Decommissioned' },
]

export function DeviceModal({ mode, device, onClose }: Props) {
  const deviceFieldNames = ['modelId', 'serialNumber', 'customName', 'status']
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    modelId: device?.modelId ?? '',
    serialNumber: device?.serialNumber ?? '',
    customName: device?.customName ?? '',
    status: device?.status ?? ('in_stock' as DeviceStatus),
  })
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrorMap>({})
  const [apiKeyToShow, setApiKeyToShow] = useState<string | null>(null)

  const { data: modelsData, isLoading: modelsLoading } = useQuery({
    queryKey: ['deviceModels', { take: 100 }],
    queryFn: () => getDeviceModels({ take: 100 }),
    enabled: mode === 'create',
  })

  const createMutation = useMutation({
    mutationFn: (body: CreateDeviceBody) => createDevice(body),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['devices'] })
      setApiKeyToShow(data.apiKey)
    },
    onError: (mutationError) => {
      const errors = extractFieldErrors(mutationError, deviceFieldNames)
      const hasRenderableFieldErrors = deviceFieldNames.some(field => !!errors[field])
      setFieldErrors(errors)
      setError(hasRenderableFieldErrors ? null : formatErrorMessage(mutationError, 'Failed to create device.'))
    },
  })

  const updateMutation = useMutation({
    mutationFn: (body: UpdateDeviceBody) => updateDevice(device!.id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] })
      onClose()
    },
    onError: (mutationError) => {
      const errors = extractFieldErrors(mutationError, deviceFieldNames)
      const hasRenderableFieldErrors = deviceFieldNames.some(field => !!errors[field])
      setFieldErrors(errors)
      setError(hasRenderableFieldErrors ? null : formatErrorMessage(mutationError, 'Failed to update device.'))
    },
  })

  const rotateKeyMutation = useMutation({
    mutationFn: () => rotateDeviceKey(device!.id),
    onSuccess: (data) => setApiKeyToShow(data.apiKey),
    onError: (mutationError) => {
      setError(formatErrorMessage(mutationError, 'Failed to generate a new key.'))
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
    if (mode === 'create') {
      if (!form.modelId || !form.serialNumber) {
        const nextErrors: FieldErrorMap = {}
        if (!form.modelId) {
          nextErrors.modelId = 'Select a model'
        }
        if (!form.serialNumber) {
          nextErrors.serialNumber = 'Serial number is required'
        }
        setFieldErrors(nextErrors)
        setError('Fill in required fields')
        return
      }
      createMutation.mutate({
        modelId: form.modelId,
        serialNumber: form.serialNumber.trim(),
        customName: form.customName.trim() || undefined,
      })
      return
    }

    updateMutation.mutate({
      status: form.status,
      customName: form.customName.trim() || undefined,
    })
  }

  const isPending = createMutation.isPending || updateMutation.isPending || rotateKeyMutation.isPending

  return (
    <Dialog open onClose={apiKeyToShow ? undefined : onClose} fullWidth maxWidth="sm">
      {apiKeyToShow ? (
        <>
          <DialogTitle sx={{ color: 'success.main' }}>Success!</DialogTitle>
          <DialogContent>
            <Typography>Save this API key for device firmware provisioning. You will not see it again.</Typography>
            <Box sx={{ bgcolor: 'grey.100', p: 2, mt: 2, borderRadius: 1, fontFamily: 'monospace', wordBreak: 'break-all', border: '1px solid #ccc' }}>
              {apiKeyToShow}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={onClose} variant="contained">Close</Button>
          </DialogActions>
        </>
      ) : (
        <>
          <DialogTitle>{mode === 'create' ? 'Add device' : 'Edit device'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              {mode === 'create' && (
                <>
                  <TextField
                    select
                    label="Model *"
                    name="modelId"
                    value={form.modelId}
                    onChange={handleChange}
                    fullWidth
                    disabled={modelsLoading}
                    error={!!fieldErrors.modelId}
                    helperText={fieldErrors.modelId}
                  >
                    <MenuItem value="" disabled>Select a model</MenuItem>
                    {modelsData?.data.map(model => <MenuItem key={model.id} value={model.id}>{model.name}</MenuItem>)}
                  </TextField>
                  <TextField
                    label="Serial number *"
                    name="serialNumber"
                    value={form.serialNumber}
                    onChange={handleChange}
                    inputProps={{ maxLength: 100 }}
                    fullWidth
                    error={!!fieldErrors.serialNumber}
                    helperText={fieldErrors.serialNumber}
                  />
                </>
              )}
              <TextField
                label="Custom name"
                name="customName"
                value={form.customName}
                onChange={handleChange}
                inputProps={{ maxLength: 100 }}
                fullWidth
                error={!!fieldErrors.customName}
                helperText={fieldErrors.customName}
              />
              {mode === 'edit' && (
                <TextField
                  select
                  label="Status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  fullWidth
                  error={!!fieldErrors.status}
                  helperText={fieldErrors.status}
                >
                  {STATUSES.map(status => <MenuItem key={status.value} value={status.value}>{status.label}</MenuItem>)}
                </TextField>
              )}
              {error && <Box sx={{ color: 'error.main', fontSize: '0.875rem' }}>{error}</Box>}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'space-between', px: 3, pb: 2 }}>
            <Box>
              {mode === 'edit' && (
                <Button onClick={() => rotateKeyMutation.mutate()} disabled={isPending} color="warning">
                  Regenerate key
                </Button>
              )}
            </Box>
            <Box>
              <Button onClick={onClose} disabled={isPending} sx={{ mr: 1 }}>Cancel</Button>
              <Button onClick={handleSubmit} variant="contained" disabled={isPending}>{isPending ? 'Saving...' : 'Save'}</Button>
            </Box>
          </DialogActions>
        </>
      )}
    </Dialog>
  )
}
