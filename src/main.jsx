import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ConvexProvider, ConvexReactClient } from 'convex/react'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import { AuthProvider } from './context/AuthContext'
import { CollectorProvider } from './context/CollectorContext'
import ErrorBoundary from './components/ErrorBoundary'
import App from './App'
import './index.css'

const convexUrl = import.meta.env.VITE_CONVEX_URL

function MissingConfigScreen() {
  return (
    <div className="config-error-screen">
      <div className="config-error-card">
        <span className="config-error-mark">A</span>
        <h1>Atelier needs a backend connection</h1>
        <p>
          Set <code>VITE_CONVEX_URL</code> in your environment (for example in <code>.env.local</code>)
          and restart the dev server to connect to your Convex deployment.
        </p>
        <p className="config-error-hint">
          Run <code>npx convex dev</code> in the project root to create or link a deployment automatically.
        </p>
      </div>
    </div>
  )
}

const root = createRoot(document.getElementById('root'))

if (!convexUrl) {
  root.render(
    <StrictMode>
      <ThemeProvider>
        <MissingConfigScreen />
      </ThemeProvider>
    </StrictMode>
  )
} else {
  const convex = new ConvexReactClient(convexUrl)
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <ThemeProvider>
          <ToastProvider>
            <ConvexProvider client={convex}>
              <BrowserRouter>
                <AuthProvider>
                  <CollectorProvider>
                    <App />
                  </CollectorProvider>
                </AuthProvider>
              </BrowserRouter>
            </ConvexProvider>
          </ToastProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </StrictMode>
  )
}
