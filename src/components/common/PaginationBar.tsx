import { Button, Stack, Typography } from '@mui/material'

type PaginationBarProps = {
  currentPage: number
  totalPages: number
  totalItems: number
  onPrev: () => void
  onNext: () => void
}

export function PaginationBar({ currentPage, totalPages, totalItems, onPrev, onNext }: PaginationBarProps) {
  return (
    <Stack direction="row" spacing={2} sx={{ mt: 3, alignItems: 'center' }}>
      <Button variant="text" onClick={onPrev} disabled={currentPage === 1}>← Back</Button>
      <Typography variant="body2">Total: {totalItems} - page {currentPage} of {totalPages}</Typography>
      <Button variant="text" onClick={onNext} disabled={currentPage >= totalPages}>Next →</Button>
    </Stack>
  )
}