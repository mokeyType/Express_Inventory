import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/context/useAuth'
import { Button, Input, Label } from '@/components/ui'
import { AuthHeader } from './AuthHeader'
import { GoogleAuthButton } from './GoogleAuthButton'
import { AuthDivider } from './AuthDivider'
import { PasswordInput } from './PasswordInput'
import { AuthError } from './AuthError'
import { getAuthErrorMessage } from './authUtils'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateRegistration(formData) {
  const errors = {}
  const name = formData.name.trim()
  const email = formData.email.trim()

  if (!name) {
    errors.name = 'Full name is required.'
  } else if (name.length > 100) {
    errors.name = 'Name must be 100 characters or less.'
  }

  if (!email) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  // Never trim or modify passwords; matches backend @Size(min = 8, max = 72)
  if (!formData.password) {
    errors.password = 'Password is required.'
  } else if (formData.password.length < 8 || formData.password.length > 72) {
    errors.password = 'Password must be between 8 and 72 characters.'
  }

  if (!formData.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (formData.password !== formData.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

function RegisterForm() {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const validationErrors = validateRegistration(formData)
  const getFieldError = (field) =>
    submitted || touched[field] ? validationErrors[field] : ''

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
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
      // Only send fields expected by backend RegisterRequest (confirmPassword stays client-side)
      await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setFormError(
        getAuthErrorMessage(
          error,
          'Unable to create your account. Please check your details and try again.',
        ),
      )
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const nameError = getFieldError('name')
  const emailError = getFieldError('email')
  const passwordError = getFieldError('password')
  const confirmError = getFieldError('confirmPassword')

  return (
    <div className="flex flex-col gap-6">
      <AuthHeader
        title="Create your account"
        description="Start managing your products and sales with ExpressInventory."
      />

      <GoogleAuthButton label="Continue with Google" disabled={submitting} />

      <AuthDivider text="or continue with email" />

      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <AuthError message={formError} />

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="register-name" required>
            Full name
          </Label>
          <Input
            id="register-name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Your full name"
            autoComplete="name"
            maxLength={100}
            disabled={submitting}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? 'register-name-error' : undefined}
            className="h-11"
          />
          {nameError && (
            <span id="register-name-error" className="text-[12px] text-error">
              {nameError}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="register-email" required>
            Email address
          </Label>
          <Input
            id="register-email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="you@example.com"
            autoComplete="email"
            disabled={submitting}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? 'register-email-error' : undefined}
            className="h-11"
          />
          {emailError && (
            <span id="register-email-error" className="text-[12px] text-error">
              {emailError}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="register-password" required>
            Password
          </Label>
          <PasswordInput
            id="register-password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Create a password"
            autoComplete="new-password"
            disabled={submitting}
            error={passwordError}
          />
          {passwordError ? (
            <span id="register-password-error" className="text-[12px] text-error">
              {passwordError}
            </span>
          ) : (
            <span className="text-[12px] text-muted-foreground">
              Use 8 to 72 characters.
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="register-confirm-password" required>
            Confirm password
          </Label>
          <PasswordInput
            id="register-confirm-password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            disabled={submitting}
            error={confirmError}
          />
          {confirmError && (
            <span id="register-confirm-password-error" className="text-[12px] text-error">
              {confirmError}
            </span>
          )}
        </div>

        <Button
          type="submit"
          disabled={submitting}
          className="mt-1 h-11 w-full text-[14px] font-medium"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{submitting ? 'Creating account…' : 'Create account'}</span>
        </Button>
      </form>

      <p className="text-center text-[13px] text-muted-foreground">
        Already have an account?{' '}
        <Link
          to="/login"
          className="rounded-sm font-medium text-primary ei-transition hover:text-primary-hover ei-focus-ring"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}

export default RegisterForm
