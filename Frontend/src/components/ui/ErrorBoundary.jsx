import { Component } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from './Button'

/**
 * Lightweight React error boundary providing a clean recovery fallback
 * for unexpected rendering failures without exposing raw JS errors.
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('UI ErrorBoundary caught:', error, info?.componentStack)
    }
  }

  handleReset = () => {
    this.setState({ hasError: false })
  }

  handleGoHome = () => {
    this.setState({ hasError: false })
    window.location.assign('/dashboard')
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-[320px] w-full flex-col items-center justify-center gap-4 px-6 py-16 text-center"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-error-subtle text-error">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex max-w-sm flex-col gap-1">
            <h2 className="text-[18px] font-semibold text-foreground">Something went wrong</h2>
            <p className="text-[13px] text-muted-foreground">
              An unexpected display error occurred. Try again or return to the dashboard.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button variant="outline" size="sm" onClick={this.handleReset}>
              Try again
            </Button>
            <Button size="sm" onClick={this.handleGoHome}>
              Return to dashboard
            </Button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export { ErrorBoundary }
