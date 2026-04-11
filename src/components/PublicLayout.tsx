import { NavLink, Outlet } from 'react-router-dom'
import { AppBar, Toolbar, Typography, Box } from '@mui/material'

export function PublicLayout() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: '#f5f7fb' }}>
      <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(12px)' }}>
        <Toolbar sx={{ gap: 2, flexWrap: 'wrap' }}>
          <Typography variant="h6" component="div" sx={{ fontWeight: 800, letterSpacing: 0.5, color: 'text.primary' }}>
            ATRIOC
          </Typography>

          <Box sx={{ flexGrow: 1 }} />

          <Typography component={NavLink} to="/" sx={{ color: 'text.primary', textDecoration: 'none', fontWeight: 600 }}>
            Heatmap
          </Typography>
        </Toolbar>
      </AppBar>

      <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, md: 3 } }}>
        <Outlet />
      </Box>
    </Box>
  )
}