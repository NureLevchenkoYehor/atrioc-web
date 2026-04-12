import { api } from './client'
import type { PaginatedResponse } from './common'
import { buildSearchParams, toQueryString } from './queryParams'

export type Profile = {
  id: string
  login: string
  role: string
  name?: string
  surname?: string
  phone?: string
  email?: string
}

export type GetProfilesQuery = {
  search?: string
  login?: string
  sortBy?: 'login' | 'name' | 'createdAt'
  sortOrder?: 'asc' | 'desc'
  take?: number
  skip?: number
}

export type CreateProfileBody = {
  login: string
  password: string
  name?: string
  surname?: string
  phone?: string
  email?: string
}

export type UpdateProfileBody = {
  name?: string
  surname?: string
  phone?: string
  email?: string
}

export function getProfiles(query: GetProfilesQuery = {}): Promise<PaginatedResponse<Profile>> {
  const params = buildSearchParams([
    ['search', query.search],
    ['login', query.login],
    ['sortBy', query.sortBy],
    ['sortOrder', query.sortOrder],
    ['take', query.take],
    ['skip', query.skip],
  ])

  return api.get(`/profiles${toQueryString(params)}`)
}

export function getCurrentProfile(): Promise<Profile> {
  return api.get('/profiles/me')
}

export function createProfile(body: CreateProfileBody): Promise<Profile> {
  return api.post('/profiles', body)
}

export function updateProfile(id: string, body: UpdateProfileBody): Promise<void> {
  return api.patch(`/profiles/${id}`, body)
}

export function deleteProfile(id: string): Promise<void> {
  return api.delete(`/profiles/${id}`)
}
