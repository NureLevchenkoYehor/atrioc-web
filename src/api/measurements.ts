import { api } from './client'
import type { PaginatedResponse } from './common'

export type GetAcousticMeasurementsQuery = {
  minLongitude: number
  maxLongitude: number
  minLatitude: number
  maxLatitude: number
  from?: string
  to?: string
  sortBy?: 'recordedAt' | 'maxDba' | 'avgDba' | 'deviceId'
  sortOrder?: 'asc' | 'desc'
  take?: number
  skip?: number
}

export type AcousticMeasurementZoneProperties = {
  avgDba: number
  maxDba: number
  measurementCount: number
}

export type AcousticMeasurementZoneFeature = {
  type: 'Feature'
  geometry: {
    type: 'Polygon'
    coordinates: number[][][]
  }
  properties: AcousticMeasurementZoneProperties
}

export type AcousticMeasurementZonesResponse = {
  type: 'FeatureCollection'
  features: AcousticMeasurementZoneFeature[]
  meta: {
    bbox: {
      minLng: number
      minLat: number
      maxLng: number
      maxLat: number
    }
    from: string
    to: string
    resolution: number
    zoneCount: number
  }
}

export type AcousticMeasurementResponseDto = {
  id: string
  deviceId: string
  location: {
    locationId: string
    coordinates: {
      longitude: number
      latitude: number
    }
  }
  maxDba: number
  avgDba: number
  intervalS: number
  measuredAt: string
}

export type AcousticMeasurementsPaginatedDto = PaginatedResponse<AcousticMeasurementResponseDto> & {
  stats: {
    maxDba: number | null
    avgDba: number | null
    uniqueDevices: number
  }
}

export function getMeasurements(query: GetAcousticMeasurementsQuery): Promise<AcousticMeasurementsPaginatedDto> {
  const params = new URLSearchParams()
  params.set('minLongitude', String(query.minLongitude))
  params.set('maxLongitude', String(query.maxLongitude))
  params.set('minLatitude', String(query.minLatitude))
  params.set('maxLatitude', String(query.maxLatitude))
  if (query.from) params.set('from', query.from)
  if (query.to) params.set('to', query.to)
  if (query.sortBy) params.set('sortBy', query.sortBy)
  if (query.sortOrder) params.set('sortOrder', query.sortOrder)
  if (query.take !== undefined) params.set('take', String(query.take))
  if (query.skip !== undefined) params.set('skip', String(query.skip))

  const qs = params.toString()
  return api.get(`/acoustic-measurements${qs ? `?${qs}` : ''}`)
}

export type GetAcousticMeasurementZonesQuery = {
  minLng: number
  minLat: number
  maxLng: number
  maxLat: number
  from: string
  to: string
  resolution?: number
}

export function getAcousticMeasurementZones(query: GetAcousticMeasurementZonesQuery): Promise<AcousticMeasurementZonesResponse> {
  const params = new URLSearchParams()
  params.set('minLng', String(query.minLng))
  params.set('minLat', String(query.minLat))
  params.set('maxLng', String(query.maxLng))
  params.set('maxLat', String(query.maxLat))
  params.set('from', query.from)
  params.set('to', query.to)
  if (query.resolution !== undefined) {
    params.set('resolution', String(query.resolution))
  }

  const qs = params.toString()
  return api.get(`/acoustic-measurements/zones${qs ? `?${qs}` : ''}`)
}
