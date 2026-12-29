import { BrowserRouter as Router } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { Toaster, TooltipProvider } from './components/ui'
import AppRoutes from './routes/AppRoutes'
import './App.css'
import './CompactUI.css'

function App() {
  return (
    <Router>
      <AuthProvider>
        <TooltipProvider>
          <div className="app-shell">
            <AppRoutes />
          </div>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </Router>
  )
}

export default App
