import { useMemo, useState, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useDebounce } from 'use-debounce'
import { Box, Typography, Paper, CircularProgress, Stack, Alert, TextField, Slider, Button } from '@mui/material'
import 'leaflet/dist/leaflet.css'
import { HeatmapLayer } from '../components/HeatmapLayer'
import { getAcousticMeasurementZones } from '../api/measurements'
import { HEATMAP_ZONE_RESOLUTION } from '../config/appConfig'
import type { Map as LeafletMap } from 'leaflet'
import { formatErrorMessage } from '../utils/errorFormatter'

type ViewportBounds = {
  minLongitude: number
  maxLongitude: number
  minLatitude: number
  maxLatitude: number
}

function getViewportFromMap(map: LeafletMap) {
  const bounds = map.getBounds()
  return {
    minLongitude: bounds.getWest(),
    maxLongitude: bounds.getEast(),
    minLatitude: bounds.getSouth(),
    maxLatitude: bounds.getNorth(),
  }
}

function MapController({ onBoundsChange }: { onBoundsChange: (bounds: ViewportBounds) => void }) {
  const map = useMap()

  useEffect(() => {
    const handleMoveEnd = () => {
      onBoundsChange(getViewportFromMap(map))
    }

    handleMoveEnd()
    map.on('moveend', handleMoveEnd)
    map.on('zoomend', handleMoveEnd)
    return () => {
      map.off('moveend', handleMoveEnd)
      map.off('zoomend', handleMoveEnd)
    }
  }, [map, onBoundsChange])

  return null
}

export function HeatmapPage() {
  const [viewport, setViewport] = useState<ViewportBounds | null>(null)
  const [dateStr, setDateStr] = useState(() => {
    const date = new Date()
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
    return date.toISOString().split('T')[0]
  })
  const [hourRange, setHourRange] = useState<number[]>([0, 24])
  const [debouncedHourRange] = useDebounce(hourRange, 500)

  const { fromISO, toISO } = useMemo(() => {
    const [year, month, day] = dateStr.split('-').map(Number)
    const fromDate = new Date(year, month - 1, day, debouncedHourRange[0], 0, 0)
    const toHour = debouncedHourRange[1] === 24 ? 23 : debouncedHourRange[1]
    const toMinSec = debouncedHourRange[1] === 24 ? 59 : 0
    const toDate = new Date(year, month - 1, day, toHour, toMinSec, toMinSec, 999)

    return { fromISO: fromDate.toISOString(), toISO: toDate.toISOString() }
  }, [dateStr, debouncedHourRange])

  const handleBoundsChange = useCallback((bounds: ViewportBounds) => {
    setViewport(prev => {
      if (
        prev &&
        prev.minLongitude === bounds.minLongitude &&
        prev.maxLongitude === bounds.maxLongitude &&
        prev.minLatitude === bounds.minLatitude &&
        prev.maxLatitude === bounds.maxLatitude
      ) {
        return prev
      }
      return bounds
    })
  }, [])

  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['acousticMeasurementZones', viewport?.minLongitude, viewport?.maxLongitude, viewport?.minLatitude, viewport?.maxLatitude, fromISO, toISO, HEATMAP_ZONE_RESOLUTION],
    queryFn: () => getAcousticMeasurementZones({
      minLng: viewport!.minLongitude,
      maxLng: viewport!.maxLongitude,
      minLat: viewport!.minLatitude,
      maxLat: viewport!.maxLatitude,
      from: fromISO,
      to: toISO,
      resolution: HEATMAP_ZONE_RESOLUTION,
    }),
    enabled: !!viewport,
    staleTime: 60000,
    placeholderData: keepPreviousData,
  })

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h4" component="h1">Measurement heatmap</Typography>
        {isFetching && <Stack direction="row" spacing={1} alignItems="center"><CircularProgress size={20} /><Typography variant="body2" color="primary">Updating zones...</Typography></Stack>}
      </Stack>

      {isError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={<Button color="inherit" size="small" onClick={() => refetch()} disabled={isFetching}>Retry</Button>}
        >
          {formatErrorMessage(error, 'Failed to load measurements.')}
        </Alert>
      )}

      <Paper elevation={2} sx={{ flexGrow: 1, borderRadius: 2, overflow: 'hidden', position: 'relative' }}>
        <MapContainer center={[49.4444, 32.0598]} zoom={13} style={{ height: '100%', width: '100%' }}>
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapController onBoundsChange={handleBoundsChange} />
          <HeatmapLayer zones={data} />
        </MapContainer>

        <Paper elevation={4} sx={{ position: 'absolute', top: 20, right: 20, backgroundColor: 'rgba(255, 255, 255, 0.95)', p: 2, borderRadius: 2, zIndex: 1000, width: 280 }}>
          <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 'bold' }}>Time range</Typography>
          <TextField type="date" size="small" fullWidth value={dateStr} onChange={e => setDateStr(e.target.value)} sx={{ mb: 3 }} />
          <Typography variant="body2" color="text.secondary" gutterBottom>Hours: {hourRange[0]}:00 - {hourRange[1] === 24 ? '23:59' : `${hourRange[1]}:00`}</Typography>
          <Box sx={{ px: 1 }}>
            <Slider value={hourRange} onChange={(_, newValue) => setHourRange(newValue as number[])} valueLabelDisplay="auto" step={1} marks min={0} max={24} disableSwap />
          </Box>
        </Paper>

        <Paper elevation={4} sx={{ position: 'absolute', bottom: 20, left: 20, backgroundColor: 'rgba(255, 255, 255, 0.95)', p: 2, borderRadius: 2, zIndex: 1000, minWidth: 220 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>Noise legend</Typography>
          <Stack spacing={1}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ width: 18, height: 12, borderRadius: 0.5, bgcolor: '#16a34a' }} />
              <Typography variant="body2">&lt; 45 dB</Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ width: 18, height: 12, borderRadius: 0.5, bgcolor: '#eab308' }} />
              <Typography variant="body2">45 - 60 dB</Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ width: 18, height: 12, borderRadius: 0.5, bgcolor: '#f97316' }} />
              <Typography variant="body2">60 - 75 dB</Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ width: 18, height: 12, borderRadius: 0.5, bgcolor: '#dc2626' }} />
              <Typography variant="body2">≥ 75 dB</Typography>
            </Stack>
          </Stack>
        </Paper>
      </Paper>
    </Box>
  )
}
