import { Navigate } from 'react-router-dom'
import { useAuth } from '@/context/useAuth'
import Loader from '@/components/auth/Loader'
import { AuthLayout } from '@/components/auth/AuthLayout'
import RegisterForm from '@/components/auth/RegisterForm'

function Register() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return <Loader message="Checking your session..." />
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <AuthLayout>
      <RegisterForm />
    </AuthLayout>
  )
}

export default Register
