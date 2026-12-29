import { BrowserRouter as Router } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { ErrorBoundary, Toaster, TooltipProvider } from './components/ui'
import AppRoutes from './routes/AppRoutes'

function App() {
  return (
    <Router>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <ErrorBoundary>
              <div className="min-h-screen w-full bg-canvas text-foreground">
                <AppRoutes />
              </div>
            </ErrorBoundary>
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </Router>
  )
}

export default App
