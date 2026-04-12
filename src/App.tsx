import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ErrorBoundary } from './components/common/ErrorBoundary'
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

function PublicBranch() {
  const location = useLocation()

  return (
    <ErrorBoundary
      title="The public area failed to render."
      message="Try moving to another public page or refresh the current view."
      resetKeys={[location.pathname]}
    >
      <PublicLayout />
    </ErrorBoundary>
  )
}

function AdminBranch() {
  const location = useLocation()

  return (
    <ErrorBoundary
      title="The admin area failed to render."
      message="Try navigating to another admin page or refresh the view."
      resetKeys={[location.pathname]}
    >
      <ProtectedRoute />
    </ErrorBoundary>
  )
}

export function App() {
  return (
    <>
      <DocumentTitleUpdater />
      <Routes>
        <Route element={<PublicBranch />}>
          <Route path="/" element={<HeatmapPage />} />
          <Route path="/login" element={<LoginPage />} />
        </Route>
        <Route element={<AdminBranch />}>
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
