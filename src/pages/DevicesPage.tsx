import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet'
import { Alert, Box, Button, CircularProgress, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import { getDevices, deleteDevice, type DeviceResponseDto, type GetDevicesQuery } from '../api/devices'
import { getDeviceModels } from '../api/deviceModels'
import { useListQueryState } from '../application/list/useListQueryState'
import { PaginationBar } from '../components/common/PaginationBar'
import { ErrorBoundary } from '../components/common/ErrorBoundary'
import { DeviceModal } from '../components/DeviceModal'
import { DEVICE_STATUS_LABELS, type DeviceStatus } from '../domain/device/status'
import 'leaflet/dist/leaflet.css'

type ModalState =
  | { mode: 'closed' }
  | { mode: 'create' }
  | { mode: 'edit'; device: DeviceResponseDto }

type FocusRequest = {
  center: [number, number]
  zoom: number
}

function MapFocusController({ request }: { request: FocusRequest | null }) {
  const map = useMap()

  useEffect(() => {
    if (!request) return
    map.closePopup()
    map.setView(request.center, request.zoom, { animate: true })
  }, [map, request])

  return null
}

export function DevicesPage() {
  const queryClient = useQueryClient()
  const [serialInput, setSerialInput] = useState('')
  const [nameInput, setNameInput] = useState('')
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' })
  const [deleteTarget, setDeleteTarget] = useState<DeviceResponseDto | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null)
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null)
  const mapSectionRef = useRef<HTMLDivElement | null>(null)

  const { query, setQuery, currentPage, getTotalPages, resetToFirstPage, goToNextPage, goToPrevPage } = useListQueryState<GetDevicesQuery>({
    take: 10,
    skip: 0,
    sortBy: 'modelName',
    sortOrder: 'asc',
  })

  const { data: modelsData } = useQuery({
    queryKey: ['deviceModels', { take: 100 }],
    queryFn: () => getDeviceModels({ take: 100 }),
  })

  const modelsMap = useMemo(() => {
    const map: Record<string, string> = {}
    modelsData?.data.forEach(model => { map[model.id] = model.name })
    return map
  }, [modelsData])

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ['devices', { ...query, serial: serialInput, name: nameInput }],
    queryFn: () => getDevices({
      ...query,
      serial: serialInput || undefined,
      name: nameInput || undefined,
    }),
    placeholderData: prev => prev,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDevice(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['devices'] }),
    onError: () => setDeleteError('Failed to delete device. Please try again.'),
  })

  function updateFilter(updates: Partial<GetDevicesQuery>) {
    setQuery(prev => ({ ...prev, ...updates, skip: 0 }))
  }

  function handleSort(field: GetDevicesQuery['sortBy']) {
    setQuery(prev => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'asc' ? 'desc' : 'asc',
      skip: 0,
    }))
  }

  function handleFocusDevice(device: DeviceResponseDto) {
    const coordinates = device.location?.coordinates
    if (!coordinates) return

    setSelectedDeviceId(device.id)
    setFocusRequest({
      center: [coordinates.latitude, coordinates.longitude],
      zoom: 15,
    })
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleDelete(device: DeviceResponseDto) {
    setDeleteError(null)
    setDeleteTarget(device)
  }

  function handleDeleteConfirm() {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget.id)
    setDeleteTarget(null)
  }

  function getDeviceLabel(device: DeviceResponseDto) {
    return device.customName?.trim() || device.serialNumber
  }

  const visibleDevices = data?.data ?? []
  const defaultMapCenter: [number, number] = [49.4444, 32.0598]

  const totalPages = getTotalPages(data?.meta.total ?? 0)

  if (isLoading) return <Box sx={{ p: 4 }}><CircularProgress /></Box>
  if (isError) return <Box sx={{ p: 4, color: 'error.main' }}>Failed to load devices</Box>

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>Devices</Typography>
      {deleteError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setDeleteError(null)}>
          {deleteError}
        </Alert>
      )}
      <Box sx={{ p: 2, mb: 3, bgcolor: 'white', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap sx={{ alignItems: 'center' }}>
          <TextField size="small" label="Serial number" value={serialInput} onChange={(e) => { setSerialInput(e.target.value); resetToFirstPage() }} sx={{ minWidth: 220, flexGrow: 1 }} />
          <TextField size="small" label="Name" value={nameInput} onChange={(e) => { setNameInput(e.target.value); resetToFirstPage() }} sx={{ minWidth: 220, flexGrow: 1 }} />
          <TextField select size="small" label="Model" value={query.modelId ?? ''} onChange={e => updateFilter({ modelId: e.target.value || undefined })} sx={{ minWidth: 150 }}>
            <MenuItem value="">All models</MenuItem>
            {modelsData?.data.map(model => <MenuItem key={model.id} value={model.id}>{model.name}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Status" value={query.status ?? ''} onChange={e => updateFilter({ status: (e.target.value as DeviceStatus) || undefined })} sx={{ minWidth: 150 }}>
            <MenuItem value="">All statuses</MenuItem>
            {Object.entries(DEVICE_STATUS_LABELS).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Activity" value={query.active ?? ''} onChange={e => updateFilter({ active: (e.target.value as 'true' | 'false') || undefined })} sx={{ minWidth: 120 }}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="true">Online</MenuItem>
            <MenuItem value="false">Offline</MenuItem>
          </TextField>
          <Button variant="contained" onClick={() => setModal({ mode: 'create' })} sx={{ ml: 'auto' }}>+ Add</Button>
        </Stack>
        {isFetching && <Typography variant="caption" color="primary" sx={{ display: 'block', mt: 1 }}>Updating data...</Typography>}
      </Box>

      {visibleDevices.length === 0 ? (
        <Typography>No devices found</Typography>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                <TableCell sx={{ fontWeight: 'bold' }}>ID</TableCell>
                <TableCell onClick={() => handleSort('modelName')} sx={{ cursor: 'pointer', fontWeight: 'bold' }}>Model {query.sortBy === 'modelName' && (query.sortOrder === 'asc' ? '↑' : '↓')}</TableCell>
                <TableCell onClick={() => handleSort('serialNumber')} sx={{ cursor: 'pointer', fontWeight: 'bold' }}>Serial {query.sortBy === 'serialNumber' && (query.sortOrder === 'asc' ? '↑' : '↓')}</TableCell>
                <TableCell onClick={() => handleSort('customName')} sx={{ cursor: 'pointer', fontWeight: 'bold' }}>Name {query.sortBy === 'customName' && (query.sortOrder === 'asc' ? '↑' : '↓')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                <TableCell onClick={() => handleSort('batteryLevel')} sx={{ cursor: 'pointer', fontWeight: 'bold' }}>Battery {query.sortBy === 'batteryLevel' && (query.sortOrder === 'asc' ? '↑' : '↓')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Activity</TableCell>
                <TableCell sx={{ fontWeight: 'bold', width: 160 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visibleDevices.map(device => (
                <TableRow key={device.id} hover selected={device.id === selectedDeviceId} onClick={() => setSelectedDeviceId(device.id)} sx={{ cursor: 'pointer' }}>
                  <TableCell sx={{ fontFamily: 'monospace' }}>{device.id}</TableCell>
                  <TableCell>{modelsMap[device.modelId] || '—'}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace' }}>{device.serialNumber}</TableCell>
                  <TableCell>{device.customName ?? '—'}</TableCell>
                  <TableCell><Chip label={DEVICE_STATUS_LABELS[device.status]} size="small" variant="outlined" /></TableCell>
                  <TableCell sx={{ color: device.batteryLevel !== null && device.batteryLevel < 20 ? 'error.main' : 'inherit' }}>{device.batteryLevel !== null ? `${device.batteryLevel}%` : '—'}</TableCell>
                  <TableCell><Chip label={device.isActive ? 'Online' : 'Offline'} color={device.isActive ? 'success' : 'default'} size="small" /></TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Stack direction="row" spacing={1}>
                      <Button size="small" variant="outlined" disabled={!device.location} onClick={() => handleFocusDevice(device)}>Focus</Button>
                      <Button size="small" variant="outlined" onClick={() => setModal({ mode: 'edit', device })}>Edit</Button>
                      <Button size="small" variant="outlined" color="error" onClick={() => handleDelete(device)} disabled={deleteMutation.isPending}>Delete</Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {(data?.meta.total ?? 0) > 0 && (
        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={data?.meta.total ?? 0}
          onPrev={goToPrevPage}
          onNext={() => goToNextPage(data?.meta.total ?? 0)}
        />
      )}

      <ErrorBoundary
        title="The device map failed to render."
        message="The table and filters are still available."
        resetLabel="Retry map"
      >
        <Paper ref={mapSectionRef} variant="outlined" sx={{ mt: 3, overflow: 'hidden' }}>
          <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography variant="h6">Device map</Typography>
            <Typography variant="body2" color="text.secondary">Use Focus in the table to center the map on a device pin.</Typography>
          </Box>
          <Box sx={{ height: 420 }}>
            <MapContainer center={defaultMapCenter} zoom={11} style={{ height: '100%', width: '100%' }}>
              <MapFocusController request={focusRequest} />
              <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {visibleDevices
                .filter(device => device.location)
                .map(device => {
                  const coordinates = device.location!.coordinates
                  return (
                    <CircleMarker
                      key={device.id}
                      center={[coordinates.latitude, coordinates.longitude]}
                      radius={device.id === selectedDeviceId ? 12 : 8}
                      pathOptions={{ color: device.id === selectedDeviceId ? '#0f766e' : '#2563eb', fillColor: device.id === selectedDeviceId ? '#0f766e' : '#2563eb', fillOpacity: 0.7 }}
                      eventHandlers={{ click: () => setSelectedDeviceId(device.id) }}
                    >
                      <Popup>
                        <Stack spacing={0.5}>
                          <Typography variant="subtitle2">{device.customName ?? device.serialNumber}</Typography>
                          <Typography variant="body2">{modelsMap[device.modelId] || 'Unknown model'}</Typography>
                          <Typography variant="body2">{DEVICE_STATUS_LABELS[device.status]}</Typography>
                        </Stack>
                      </Popup>
                    </CircleMarker>
                  )
                })}
            </MapContainer>
          </Box>
        </Paper>
      </ErrorBoundary>

      {modal.mode !== 'closed' && (
        <DeviceModal mode={modal.mode} device={modal.mode === 'edit' ? modal.device : undefined} onClose={() => setModal({ mode: 'closed' })} />
      )}

      <Dialog open={deleteTarget !== null} onClose={() => setDeleteTarget(null)} fullWidth maxWidth="sm">
        <DialogTitle>Delete device</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Alert severity="warning">
              This will permanently delete {deleteTarget ? getDeviceLabel(deleteTarget) : 'the selected device'}. This action cannot be undone.
            </Alert>
            <Typography>
              Are you sure you want to continue?
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleteMutation.isPending}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDeleteConfirm} disabled={deleteMutation.isPending}>
            {deleteMutation.isPending ? 'Deleting...' : 'Delete device'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
