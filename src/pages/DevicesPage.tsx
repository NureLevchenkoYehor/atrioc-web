import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import { Box, Button, TextField, Typography, Paper, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, CircularProgress, Stack, Chip } from '@mui/material'
import { getDevices, deleteDevice, type DeviceResponseDto, type GetDevicesQuery, type DeviceStatus } from '../api/devices'
import { getDeviceModels } from '../api/deviceModels'
import { DeviceModal } from '../components/DeviceModal'
import 'leaflet/dist/leaflet.css'

type ModalState =
  | { mode: 'closed' }
  | { mode: 'create' }
  | { mode: 'edit'; device: DeviceResponseDto }

const STATUS_LABELS: Record<DeviceStatus, string> = {
  in_stock: 'На складі',
  deployed: 'Розгорнуто',
  fixing: 'В ремонті',
  decommissioned: 'Списано',
}

export function DevicesPage() {
  const queryClient = useQueryClient()
  const [serialInput, setSerialInput] = useState('')
  const [nameInput, setNameInput] = useState('')
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' })
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null)

  const [query, setQuery] = useState<GetDevicesQuery>({ take: 10, skip: 0, sortBy: 'modelName', sortOrder: 'asc' })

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

  function handleNextPage() { setQuery(prev => ({ ...prev, skip: (prev.skip ?? 0) + (prev.take ?? 10) })) }
  function handlePrevPage() { setQuery(prev => ({ ...prev, skip: Math.max(0, (prev.skip ?? 0) - (prev.take ?? 10)) })) }

  const visibleDevices = data?.data ?? []
  const selectedDevice = visibleDevices.find(device => device.id === selectedDeviceId) ?? null
  const mapCenter = selectedDevice?.location?.coordinates
    ? [selectedDevice.location.coordinates.latitude, selectedDevice.location.coordinates.longitude] as [number, number]
    : [49.4444, 32.0598] as [number, number]

  const totalPages = Math.ceil((data?.meta.total ?? 0) / (query.take ?? 10)) || 1
  const currentPage = Math.floor((query.skip ?? 0) / (query.take ?? 10)) + 1

  if (isLoading) return <Box sx={{ p: 4 }}><CircularProgress /></Box>
  if (isError) return <Box sx={{ p: 4, color: 'error.main' }}>Не вдалось завантажити пристрої</Box>

  return (
    <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1.15fr 0.85fr' }, p: 3 }}>
      <Box>
        <Typography variant="h4" gutterBottom>Пристрої</Typography>
        <Box sx={{ p: 2, mb: 3, bgcolor: 'white', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap sx={{ alignItems: 'center' }}>
            <TextField size="small" label="Серійний номер" value={serialInput} onChange={(e) => { setSerialInput(e.target.value); setQuery(prev => ({ ...prev, skip: 0 })) }} sx={{ minWidth: 220, flexGrow: 1 }} />
            <TextField size="small" label="Назва" value={nameInput} onChange={(e) => { setNameInput(e.target.value); setQuery(prev => ({ ...prev, skip: 0 })) }} sx={{ minWidth: 220, flexGrow: 1 }} />
            <TextField select size="small" label="Модель" value={query.modelId ?? ''} onChange={e => updateFilter({ modelId: e.target.value || undefined })} sx={{ minWidth: 150 }}>
              <MenuItem value="">Всі моделі</MenuItem>
              {modelsData?.data.map(model => <MenuItem key={model.id} value={model.id}>{model.name}</MenuItem>)}
            </TextField>
            <TextField select size="small" label="Статус" value={query.status ?? ''} onChange={e => updateFilter({ status: (e.target.value as DeviceStatus) || undefined })} sx={{ minWidth: 150 }}>
              <MenuItem value="">Всі статуси</MenuItem>
              {Object.entries(STATUS_LABELS).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
            </TextField>
            <TextField select size="small" label="Активність" value={query.active ?? ''} onChange={e => updateFilter({ active: (e.target.value as 'true' | 'false') || undefined })} sx={{ minWidth: 120 }}>
              <MenuItem value="">Всі</MenuItem>
              <MenuItem value="true">Онлайн</MenuItem>
              <MenuItem value="false">Офлайн</MenuItem>
            </TextField>
            <Button variant="contained" onClick={() => setModal({ mode: 'create' })} sx={{ ml: 'auto' }}>+ Додати</Button>
          </Stack>
          {isFetching && <Typography variant="caption" color="primary" sx={{ display: 'block', mt: 1 }}>Оновлення даних...</Typography>}
        </Box>

        {visibleDevices.length === 0 ? (
          <Typography>Пристроїв не знайдено</Typography>
        ) : (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                  <TableCell onClick={() => handleSort('modelName')} sx={{ cursor: 'pointer', fontWeight: 'bold' }}>Модель {query.sortBy === 'modelName' && (query.sortOrder === 'asc' ? '↑' : '↓')}</TableCell>
                  <TableCell onClick={() => handleSort('serialNumber')} sx={{ cursor: 'pointer', fontWeight: 'bold' }}>Серійник {query.sortBy === 'serialNumber' && (query.sortOrder === 'asc' ? '↑' : '↓')}</TableCell>
                  <TableCell onClick={() => handleSort('customName')} sx={{ cursor: 'pointer', fontWeight: 'bold' }}>Назва {query.sortBy === 'customName' && (query.sortOrder === 'asc' ? '↑' : '↓')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Статус</TableCell>
                  <TableCell onClick={() => handleSort('batteryLevel')} sx={{ cursor: 'pointer', fontWeight: 'bold' }}>Батарея {query.sortBy === 'batteryLevel' && (query.sortOrder === 'asc' ? '↑' : '↓')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Активність</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', width: 160 }}>Дії</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleDevices.map(device => (
                  <TableRow key={device.id} hover selected={device.id === selectedDeviceId} onClick={() => setSelectedDeviceId(device.id)} sx={{ cursor: 'pointer' }}>
                    <TableCell>{modelsMap[device.modelId] || '—'}</TableCell>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{device.serialNumber}</TableCell>
                    <TableCell>{device.customName ?? '—'}</TableCell>
                    <TableCell><Chip label={STATUS_LABELS[device.status]} size="small" variant="outlined" /></TableCell>
                    <TableCell sx={{ color: device.batteryLevel !== null && device.batteryLevel < 20 ? 'error.main' : 'inherit' }}>{device.batteryLevel !== null ? `${device.batteryLevel}%` : '—'}</TableCell>
                    <TableCell><Chip label={device.isActive ? 'Онлайн' : 'Офлайн'} color={device.isActive ? 'success' : 'default'} size="small" /></TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <Stack direction="row" spacing={1}>
                        <Button size="small" variant="outlined" onClick={() => setModal({ mode: 'edit', device })}>Ред.</Button>
                        <Button size="small" variant="outlined" color="error" onClick={() => { if (confirm('Архівувати пристрій?')) deleteMutation.mutate(device.id) }}>Вид.</Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {(data?.meta.total ?? 0) > 0 && (
          <Stack direction="row" spacing={2} sx={{ mt: 3, alignItems: 'center' }}>
            <Button variant="text" onClick={handlePrevPage} disabled={currentPage === 1}>← Назад</Button>
            <Typography variant="body2">Сторінка {currentPage} з {totalPages} (Всього: {data?.meta.total})</Typography>
            <Button variant="text" onClick={handleNextPage} disabled={currentPage >= totalPages}>Вперед →</Button>
          </Stack>
        )}
      </Box>

      <Paper variant="outlined" sx={{ minHeight: 620, overflow: 'hidden' }}>
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h6">Карта пристроїв</Typography>
          <Typography variant="body2" color="text.secondary">Клік по піну синхронізується з рядком таблиці.</Typography>
        </Box>
        <Box sx={{ height: 560 }}>
          <MapContainer center={mapCenter} zoom={selectedDevice ? 15 : 11} style={{ height: '100%', width: '100%' }}>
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
                        <Typography variant="body2">{STATUS_LABELS[device.status]}</Typography>
                      </Stack>
                    </Popup>
                  </CircleMarker>
                )
              })}
          </MapContainer>
        </Box>
      </Paper>

      {modal.mode !== 'closed' && (
        <DeviceModal mode={modal.mode} device={modal.mode === 'edit' ? modal.device : undefined} onClose={() => setModal({ mode: 'closed' })} />
      )}
    </Box>
  )
}
