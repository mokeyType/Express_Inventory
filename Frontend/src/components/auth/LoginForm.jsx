import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/context/useAuth'
import { Button, Input, Label } from '@/components/ui'
import { AuthHeader } from './AuthHeader'
import { GoogleAuthButton } from './GoogleAuthButton'
import { AuthDivider } from './AuthDivider'
import { PasswordInput } from './PasswordInput'
import { AuthError } from './AuthError'
import { getAuthErrorMessage, getSafeRedirectPath } from './authUtils'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateLogin(credentials) {
  const errors = {}
  const email = credentials.email.trim()

  if (!email) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  // Do not trim or alter password
  if (!credentials.password) {
    errors.password = 'Password is required.'
  }

  return errors
}

function LoginForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  const [credentials, setCredentials] = useState({ email: '', password: '' })
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const redirectTo = getSafeRedirectPath(location.state?.from?.pathname)
  const validationErrors = validateLogin(credentials)

  const getFieldError = (field) =>
    submitted || touched[field] ? validationErrors[field] : ''

  const handleChange = (event) => {
    const { name, value } = event.target
    setCredentials((current) => ({ ...current, [name]: value }))
    if (formError) setFormError('')
  }

  const handleBlur = (event) => {
    const { name } = event.target
    setTouched((current) => ({ ...current, [name]: true }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submittingRef.current) return

    setSubmitted(true)
    setFormError('')

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    try {
      await login({
        email: credentials.email.trim(),
        password: credentials.password,
      })
      navigate(redirectTo, { replace: true })
    } catch (error) {
      setFormError(
        getAuthErrorMessage(
          error,
          'Unable to sign in. Please check your credentials and try again.',
        ),
      )
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const emailError = getFieldError('email')
  const passwordError = getFieldError('password')

  return (
    <div className="flex flex-col gap-6">
      <AuthHeader
        title="Welcome back"
        description="Sign in to manage your inventory and sales."
      />

      <GoogleAuthButton label="Continue with Google" disabled={submitting} />

      <AuthDivider text="or continue with email" />

      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <AuthError message={formError} />

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="login-email" required>
            Email address
          </Label>
          <Input
            id="login-email"
            name="email"
            type="email"
            value={credentials.email}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="you@example.com"
            autoComplete="email"
            disabled={submitting}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? 'login-email-error' : undefined}
            className="h-11"
          />
          {emailError && (
            <span id="login-email-error" className="text-[12px] text-error">
              {emailError}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="login-password" required>
            Password
          </Label>
          <PasswordInput
            id="login-password"
            name="password"
            value={credentials.password}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={submitting}
            error={passwordError}
          />
          {passwordError && (
            <span id="login-password-error" className="text-[12px] text-error">
              {passwordError}
            </span>
          )}
        </div>

        <Button
          type="submit"
          disabled={submitting}
          className="mt-1 h-11 w-full text-[14px] font-medium"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{submitting ? 'Signing in…' : 'Sign in'}</span>
        </Button>
      </form>

      <p className="text-center text-[13px] text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          className="rounded-sm font-medium text-primary ei-transition hover:text-primary-hover ei-focus-ring"
        >
          Sign up
        </Link>
      </p>
    </div>
  )
}

export default LoginForm
