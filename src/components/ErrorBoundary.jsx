import { Component } from 'react'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error('Atelier uncaught error:', error, info)
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null })
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="config-error-screen">
          <div className="config-error-card">
            <span className="config-error-mark">A</span>
            <h1>Something interrupted your studio</h1>
            <p>
              An unexpected error occurred while rendering this view. Reloading usually restores your workspace cleanly.
            </p>
            {this.state.error?.message && (
              <p className="config-error-hint">
                <code>{this.state.error.message}</code>
              </p>
            )}
            <button type="button" className="btn btn-primary" onClick={this.handleReload}>
              Reload Atelier
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
