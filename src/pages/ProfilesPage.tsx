import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useDebounce } from 'use-debounce'
import { Box, Button, TextField, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, CircularProgress, Stack } from '@mui/material'
import { getCurrentProfile, getProfiles, deleteProfile, type Profile, type GetProfilesQuery } from '../api/profiles'
import { ProfileModal } from '../components/ProfileModal'
import { useAuth } from '../auth/useAuth'
import { invalidateProfilesList } from '../application/cachePolicy'
import { profileKeys } from '../application/queryKeys'

type ModalState =
  | { mode: 'closed' }
  | { mode: 'create' }
  | { mode: 'edit', profile: Profile }

export function ProfilesPage() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch] = useDebounce(searchInput, 300)
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' })

  const [query, setQuery] = useState<GetProfilesQuery>({ take: 10, skip: 0, sortBy: 'login', sortOrder: 'asc' })

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: profileKeys.list({ ...query, search: debouncedSearch }),
    queryFn: () => getProfiles({ ...query, search: debouncedSearch }),
    placeholderData: prev => prev,
  })

  const meQuery = useQuery({
    queryKey: profileKeys.me(),
    queryFn: getCurrentProfile,
    staleTime: 30_000,
  })

  const deleteMutation = useMutation({
    mutationFn: ({ id }: { id: string, isSelf: boolean }) => deleteProfile(id),
    onSuccess: (_result, variables) => {
      void invalidateProfilesList(queryClient)
      if (variables.isSelf) {
        auth.logout()
      }
    },
  })

  function handleSearch(e: React.ChangeEvent<HTMLInputElement>) {
    setSearchInput(e.target.value)
    setQuery(prev => ({ ...prev, skip: 0 }))
  }

  function handleSort(field: GetProfilesQuery['sortBy']) {
    setQuery(prev => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'asc' ? 'desc' : 'asc',
      skip: 0,
    }))
  }

  function handleNextPage() { setQuery(prev => ({ ...prev, skip: (prev.skip ?? 0) + (prev.take ?? 10) })) }
  function handlePrevPage() { setQuery(prev => ({ ...prev, skip: Math.max(0, (prev.skip ?? 0) - (prev.take ?? 10)) })) }

  function handleDelete(id: string) {
    const isSelf = id === meQuery.data?.id
    const warning = isSelf
      ? 'You are deleting your own account. You will be logged out immediately after deletion. Continue?'
      : 'Archive profile?'
    if (confirm(warning)) {
      deleteMutation.mutate({ id, isSelf })
    }
  }

  const currentPage = Math.floor((query.skip ?? 0) / (query.take ?? 10)) + 1
  const totalPages = Math.ceil((data?.meta.total ?? 0) / (query.take ?? 10)) || 1

  if (isLoading) return <Box sx={{ p: 4 }}><CircularProgress /></Box>
  if (isError) return <Box sx={{ p: 4, color: 'error.main' }}>Failed to load profiles</Box>

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>Profiles</Typography>
      <Stack direction="row" spacing={2} sx={{ mb: 3, alignItems: 'center' }}>
        <TextField size="small" variant="outlined" value={searchInput} placeholder="Search by name or login..." onChange={handleSearch} sx={{ width: 300 }} />
        <Button variant="contained" onClick={() => setModal({ mode: 'create' })}>Create profile</Button>
        {isFetching && <CircularProgress size={24} />}
      </Stack>

      {data?.data.length === 0 ? (
        <Typography>Nothing found</Typography>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                <TableCell onClick={() => handleSort('login')} sx={{ cursor: 'pointer', fontWeight: 'bold' }}>Login {query.sortBy === 'login' && (query.sortOrder === 'asc' ? '↑' : '↓')}</TableCell>
                <TableCell onClick={() => handleSort('name')} sx={{ cursor: 'pointer', fontWeight: 'bold' }}>Name {query.sortBy === 'name' && (query.sortOrder === 'asc' ? '↑' : '↓')}</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Surname</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Email</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Phone</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Role</TableCell>
                <TableCell sx={{ fontWeight: 'bold', width: 200 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data?.data.map(profile => (
                <TableRow key={profile.id} hover>
                  <TableCell>{profile.login}</TableCell>
                  <TableCell>{profile.name ?? '—'}</TableCell>
                  <TableCell>{profile.surname ?? '—'}</TableCell>
                  <TableCell>{profile.email ?? '—'}</TableCell>
                  <TableCell>{profile.phone ?? '—'}</TableCell>
                  <TableCell>{profile.role}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <Button size="small" variant="outlined" onClick={() => setModal({ mode: 'edit', profile })}>Edit</Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        disabled={profile.role === 'superadmin'}
                        onClick={() => handleDelete(profile.id)}
                      >
                        Delete
                      </Button>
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
          <Button variant="text" onClick={handlePrevPage} disabled={currentPage === 1}>← Back</Button>
          <Typography variant="body2">Total: {data?.meta.total} - page {currentPage} of {totalPages}</Typography>
          <Button variant="text" onClick={handleNextPage} disabled={currentPage >= totalPages}>Next →</Button>
        </Stack>
      )}

      {modal.mode !== 'closed' && (
        <ProfileModal mode={modal.mode} profile={modal.mode === 'edit' ? modal.profile : undefined} onClose={() => setModal({ mode: 'closed' })} />
      )}
    </Box>
  )
}
