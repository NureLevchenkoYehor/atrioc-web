import { api } from './client'
import type { PaginatedResponse } from './common'
import { buildSearchParams, toQueryString } from './queryParams'

export type DeviceModel = {
  id: string
  name: string
}

export type DeviceModelDeviceCountDto = {
  deviceCount: number
}

export type GetDeviceModelsQuery = {
  search?: string
  sortBy?: 'name'
  sortOrder?: 'asc' | 'desc'
  take?: number
  skip?: number
}

export type CreateDeviceModelBody = {
  name: string
}

export type UpdateDeviceModelBody = {
  name: string
}

export function getDeviceModels(query: GetDeviceModelsQuery = {}): Promise<PaginatedResponse<DeviceModel>> {
  const params = buildSearchParams([
    ['search', query.search],
    ['sortBy', query.sortBy],
    ['sortOrder', query.sortOrder],
    ['take', query.take],
    ['skip', query.skip],
  ])

  return api.get(`/device-models${toQueryString(params)}`)
}

export function createDeviceModel(body: CreateDeviceModelBody): Promise<DeviceModel> {
  return api.post('/device-models', body)
}

export function updateDeviceModel(id: string, body: UpdateDeviceModelBody): Promise<void> {
  return api.patch(`/device-models/${id}`, body)
}

export function getDeviceModelDeviceCount(id: string): Promise<DeviceModelDeviceCountDto> {
  return api.get(`/device-models/${id}/device-count`)
}

export function deleteDeviceModel(id: string): Promise<void> {
  return api.delete(`/device-models/${id}`)
}
