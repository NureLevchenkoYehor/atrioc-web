import { api } from './client'
import type { PaginatedResponse } from './common'
import { buildSearchParams, toQueryString } from './queryParams'

export type DeviceStatus = 'in_stock' | 'deployed' | 'fixing' | 'decommissioned'

export type DeviceLocation = {
  locationId: string
  coordinates: {
    longitude: number
    latitude: number
  }
}

export type DeviceResponseDto = {
  id: string
  modelId: string
  serialNumber: string
  status: DeviceStatus
  customName?: string
  batteryLevel: number | null
  lastSeenAt: string | null
  isActive: boolean
  location: DeviceLocation | null
}

export type DeviceCreatedResponseDto = DeviceResponseDto & {
  apiKey: string
}

export type GetDevicesQuery = {
  modelId?: string
  status?: DeviceStatus
  active?: 'true' | 'false'
  serial?: string
  name?: string
  sortBy?: 'modelName' | 'serialNumber' | 'customName' | 'batteryLevel'
  sortOrder?: 'asc' | 'desc'
  take?: number
  skip?: number
}

export type CreateDeviceBody = {
  modelId: string
  serialNumber: string
  customName?: string
}

export type UpdateDeviceBody = {
  status?: DeviceStatus
  customName?: string
}

export function getDevices(query: GetDevicesQuery = {}): Promise<PaginatedResponse<DeviceResponseDto>> {
  const params = buildSearchParams([
    ['modelId', query.modelId],
    ['status', query.status],
    ['active', query.active],
    ['serial', query.serial],
    ['name', query.name],
    ['sortBy', query.sortBy],
    ['sortOrder', query.sortOrder],
    ['take', query.take],
    ['skip', query.skip],
  ])

  return api.get(`/devices${toQueryString(params)}`)
}

export function createDevice(body: CreateDeviceBody): Promise<DeviceCreatedResponseDto> {
  return api.post('/devices', body)
}

export function updateDevice(id: string, body: UpdateDeviceBody): Promise<void> {
  return api.patch(`/devices/${id}`, body)
}

export function deleteDevice(id: string): Promise<void> {
  return api.delete(`/devices/${id}`)
}

export function rotateDeviceKey(id: string): Promise<{ apiKey: string }> {
  return api.post(`/devices/${id}/rotate-key`, {})
}
