import { api } from './client'
import type { PaginatedResponse } from './common'
import { buildSearchParams, toQueryString } from './queryParams'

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
  const params = buildSearchParams([
    ['minLongitude', query.minLongitude],
    ['maxLongitude', query.maxLongitude],
    ['minLatitude', query.minLatitude],
    ['maxLatitude', query.maxLatitude],
    ['from', query.from],
    ['to', query.to],
    ['sortBy', query.sortBy],
    ['sortOrder', query.sortOrder],
    ['take', query.take],
    ['skip', query.skip],
  ])

  return api.get(`/acoustic-measurements${toQueryString(params)}`)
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
  const params = buildSearchParams([
    ['minLng', query.minLng],
    ['minLat', query.minLat],
    ['maxLng', query.maxLng],
    ['maxLat', query.maxLat],
    ['from', query.from],
    ['to', query.to],
    ['resolution', query.resolution],
  ])

  return api.get(`/acoustic-measurements/zones${toQueryString(params)}`)
}
