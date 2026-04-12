import type { QueryClient } from '@tanstack/react-query'
import { profileKeys } from './queryKeys'

export function invalidateProfilesList(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: profileKeys.lists() })
}

export function invalidateProfileDetail(queryClient: QueryClient, id: string) {
  return queryClient.invalidateQueries({ queryKey: profileKeys.detail(id) })
}

export function invalidateProfileMe(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: profileKeys.me() })
}

export function invalidateProfilesListAndMe(queryClient: QueryClient) {
  return Promise.all([
    invalidateProfilesList(queryClient),
    invalidateProfileMe(queryClient),
  ])
}