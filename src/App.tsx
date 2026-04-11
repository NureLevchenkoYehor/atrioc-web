import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import { PublicLayout } from './components/PublicLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { LoginPage } from './pages/LoginPage'
import { HeatmapPage } from './pages/HeatmapPage'
import { DevicesPage } from './pages/DevicesPage'
import { ProfilesPage } from './pages/ProfilesPage'
import { DeviceModelsPage } from './pages/DeviceModelsPage'
import { MyProfilePage } from './pages/MyProfilePage'

function DocumentTitleUpdater() {
  const location = useLocation()

  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'Heatmap',
      '/login': 'Login',
      '/admin/profile': 'My Profile',
      '/admin/profiles': 'Profiles',
      '/admin/devices': 'Devices',
      '/admin/models': 'Models',
    }

    document.title = titles[location.pathname] ?? 'ATRIOC'
  }, [location.pathname])

  return null
}

export function App() {
  return (
    <>
      <DocumentTitleUpdater />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HeatmapPage />} />
          <Route path="/login" element={<LoginPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<Navigate to="/admin/devices" replace />} />
          <Route element={<Layout />}>
            <Route path="/admin/profile" element={<MyProfilePage />} />
            <Route path="/admin/profiles" element={<ProfilesPage />} />
            <Route path="/admin/models" element={<DeviceModelsPage />} />
            <Route path="/admin/devices" element={<DevicesPage />} />
          </Route>
          <Route path="/admin/*" element={<Navigate to="/admin/devices" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
