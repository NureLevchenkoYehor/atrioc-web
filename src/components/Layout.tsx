import { NavLink, Outlet } from 'react-router-dom'
import { AppBar, Toolbar, Typography, Button, Box, Stack } from '@mui/material'
import { useAuth } from '../auth/useAuth'

export function Layout() {
  const auth = useAuth()

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: '#f5f7fb' }}>
      <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(12px)' }}>
        <Toolbar sx={{ gap: 2, flexWrap: 'wrap' }}>
          <Typography variant="h6" component="div" sx={{ fontWeight: 800, letterSpacing: 0.5, color: 'text.primary' }}>
            ATRIOC
          </Typography>

          <Stack direction="row" spacing={1} sx={{ flexGrow: 1, flexWrap: 'wrap' }}>
            <Button component={NavLink} to="/" sx={{ color: 'text.primary', '&.active': { bgcolor: 'primary.main', color: 'primary.contrastText' } }}>
              Heatmap
            </Button>
            {auth.isAuthenticated && (
              <>
                <Button component={NavLink} to="/admin/devices" sx={{ color: 'text.primary', '&.active': { bgcolor: 'primary.main', color: 'primary.contrastText' } }}>
                  Devices
                </Button>
                <Button component={NavLink} to="/admin/profiles" sx={{ color: 'text.primary', '&.active': { bgcolor: 'primary.main', color: 'primary.contrastText' } }}>
                  Profiles
                </Button>
                <Button component={NavLink} to="/admin/models" sx={{ color: 'text.primary', '&.active': { bgcolor: 'primary.main', color: 'primary.contrastText' } }}>
                  Models
                </Button>
              </>
            )}
          </Stack>

          {auth.isAuthenticated ? (
            <Button variant="outlined" onClick={auth.logout}>Logout</Button>
          ) : (
            <Button variant="contained" component={NavLink} to="/login">Admin login</Button>
          )}
        </Toolbar>
      </AppBar>

      <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, md: 3 } }}>
        <Outlet />
      </Box>
    </Box>
  )
}
