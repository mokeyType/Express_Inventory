import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from '../components/layout'
import Loader from '../components/auth/Loader'
import ProtectedRoute from './ProtectedRoute'

const Landing = lazy(() => import('../pages/Landing'))
const Login = lazy(() => import('../pages/auth/Login'))
const Register = lazy(() => import('../pages/auth/Register'))
const Dashboard = lazy(() => import('../pages/Dashboard'))
const Products = lazy(() => import('../pages/Products'))
const Sales = lazy(() => import('../pages/Sales'))
const SalePaymentPage = lazy(() => import('../pages/Sales/SalePaymentPage'))
const PendingSalesPage = lazy(() => import('../pages/PendingSales/PendingSalesPage'))
const PaymentsPage = lazy(() => import('../pages/Payments/PaymentsPage'))
const AboutUs = lazy(() => import('../pages/AboutUs'))
const UserSettings = lazy(() => import('../pages/UserSettings'))

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Suspense fallback={<Loader message="Loading ExpressInventory..." />}>
            <Landing />
          </Suspense>
        }
      />
      <Route
        path="/login"
        element={
          <Suspense fallback={<Loader message="Loading sign in..." />}>
            <Login />
          </Suspense>
        }
      />
      <Route
        path="/register"
        element={
          <Suspense fallback={<Loader message="Loading registration..." />}>
            <Register />
          </Suspense>
        }
      />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/home" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/products" element={<Products />} />
          <Route path="/sales" element={<Sales />} />
          <Route path="/sales/:saleId/payment" element={<SalePaymentPage />} />
          <Route path="/pending-sales" element={<PendingSalesPage />} />
          <Route path="/payments" element={<PaymentsPage />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/settings" element={<UserSettings />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRoutes
