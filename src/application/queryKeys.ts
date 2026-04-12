import type { GetProfilesQuery } from '../api/profiles'

type ProfilesListQuery = GetProfilesQuery & {
  search?: string
}

export const profileKeys = {
  all: ['profiles'] as const,
  lists: () => [...profileKeys.all, 'list'] as const,
  list: (query: ProfilesListQuery) => [...profileKeys.lists(), query] as const,
  details: () => [...profileKeys.all, 'detail'] as const,
  detail: (id: string) => [...profileKeys.details(), id] as const,
  me: () => ['profile-me'] as const,
}