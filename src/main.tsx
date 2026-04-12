import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import { App } from './App'
import { AuthProvider } from './auth/AuthContext'
import { mapToAppError } from './application/errors/errorMapper'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { AppNotifier } from './components/common/AppNotifier'
import { notifyAppError } from './components/common/appErrorNotifier'
import { isRetriableError } from './utils/errorFormatter'
import './index.css'

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      console.error('Query failed:', error)
      notifyAppError(mapToAppError(error))
    },
  }),
  mutationCache: new MutationCache({
    onError: (error) => {
      console.error('Mutation failed:', error)
      notifyAppError(mapToAppError(error))
    },
  }),
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => failureCount < 3 && isRetriableError(error),
      retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      retry: (failureCount, error) => failureCount < 1 && isRetriableError(error),
      retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 5000),
    },
  },
})
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#0f766e' },
    background: { default: '#f5f7fb' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <AppNotifier />
          <ErrorBoundary
            title="The app shell failed to render."
            message="Reload the page to try again."
            resetLabel="Reload app"
            onReset={() => window.location.reload()}
          >
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </ErrorBoundary>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
