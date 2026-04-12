import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material'

type ErrorBoundaryProps = {
  children: ReactNode
  title: string
  message: string
  resetLabel?: string
  onReset?: () => void
  resetKeys?: readonly unknown[]
}

type ErrorBoundaryState = {
  hasError: boolean
  error: Error | null
}

function areResetKeysEqual(left: readonly unknown[] = [], right: readonly unknown[] = []) {
  if (left.length !== right.length) return false

  return left.every((value, index) => Object.is(value, right[index]))
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Render error caught by boundary:', error, errorInfo)
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (!this.state.hasError) return

    if (!areResetKeysEqual(prevProps.resetKeys, this.props.resetKeys)) {
      this.setState({ hasError: false, error: null })
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
    this.props.onReset?.()
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <Box sx={{ p: 3 }}>
        <Paper
          elevation={0}
          sx={{
            maxWidth: 720,
            border: '1px solid',
            borderColor: 'error.light',
            bgcolor: 'rgba(211, 47, 47, 0.04)',
            p: 3,
          }}
        >
          <Stack spacing={2}>
            <Alert severity="error" variant="outlined">
              {this.props.title}
            </Alert>
            <Typography variant="body1">{this.props.message}</Typography>
            <Typography variant="body2" color="text.secondary">
              You can try again without leaving the page.
            </Typography>
            {this.state.error && (
              <Typography variant="caption" sx={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }} color="text.secondary">
                {this.state.error.message}
              </Typography>
            )}
            <Box>
              <Button variant="contained" onClick={this.handleReset}>
                {this.props.resetLabel ?? 'Try again'}
              </Button>
            </Box>
          </Stack>
        </Paper>
      </Box>
    )
  }
}