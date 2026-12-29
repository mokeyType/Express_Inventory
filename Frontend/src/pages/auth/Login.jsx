import { Navigate } from 'react-router-dom'
import { useAuth } from '@/context/useAuth'
import Loader from '@/components/auth/Loader'
import { AuthLayout } from '@/components/auth/AuthLayout'
import LoginForm from '@/components/auth/LoginForm'

function Login() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return <Loader message="Checking your session..." />
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  )
}

export default Login
