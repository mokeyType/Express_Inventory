import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Loader2, MailCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/useAuth'
import api from '@/services/api'
import { getNormalizedErrorMessage, getRetryAfterSeconds } from '@/lib/errors'
import { Button, Input, Label } from '@/components/ui'
import { OtpInput } from '@/components/settings/OtpInput'
import { AuthHeader } from './AuthHeader'
import { GoogleAuthButton } from './GoogleAuthButton'
import { AuthDivider } from './AuthDivider'
import { PasswordInput } from './PasswordInput'
import { AuthError } from './AuthError'
import { cn } from '@/lib/utils'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const STEPS = [
  { id: 1, label: 'Details' },
  { id: 2, label: 'Verify email' },
  { id: 3, label: 'Password' },
]

function validateDetails(name, email) {
  const errors = {}
  const trimmedName = name.trim()
  const trimmedEmail = email.trim()

  if (!trimmedName) {
    errors.name = 'Full name is required.'
  } else if (trimmedName.length > 100) {
    errors.name = 'Name must be 100 characters or less.'
  }

  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.'
  }

  return errors
}

function validatePassword(password, confirmPassword) {
  const errors = {}
  // Never trim or modify passwords; matches backend @Size(min = 8, max = 72)
  if (!password) {
    errors.password = 'Password is required.'
  } else if (password.length < 8 || password.length > 72) {
    errors.password = 'Password must be between 8 and 72 characters.'
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

function RegisterForm() {
  const navigate = useNavigate()
  const { register } = useAuth()

  // 1: Name & Email -> 2: OTP Verification -> 3: Password Setup
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [challengeId, setChallengeId] = useState('')
  const [maskedEmail, setMaskedEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resendCountdown, setResendCountdown] = useState(0)
  // Kept strictly in component memory — never written to localStorage/sessionStorage.
  const [verificationToken, setVerificationToken] = useState('')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  useEffect(() => {
    if (resendCountdown <= 0) return undefined
    const timer = window.setInterval(() => {
      setResendCountdown((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendCountdown])

  const resetToStep1 = () => {
    setStep(1)
    setChallengeId('')
    setMaskedEmail('')
    setOtp('')
    setResendCountdown(0)
    setVerificationToken('')
    setPassword('')
    setConfirmPassword('')
    setFieldErrors({})
    setFormError('')
  }

  const handleSendOtp = async (event) => {
    if (event) event.preventDefault()
    if (submittingRef.current) return

    const errors = validateDetails(name, email)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setFieldErrors({})
    setFormError('')
    setOtp('')

    try {
      const response = await api.post('/auth/register/otp/send', {
        name: name.trim(),
        email: email.trim(),
      })
      const data = response.data
      setChallengeId(data.challengeId)
      setMaskedEmail(data.maskedEmail || email.trim())
      setResendCountdown(Number(data.resendAfter ?? 60))
      setStep(2)
      toast.success('If eligible, a 6-digit verification code has been sent to your email.')
    } catch (error) {
      const retryAfter = getRetryAfterSeconds(error)
      if (retryAfter > 0) {
        setResendCountdown(retryAfter)
      }
      setFormError(
        getNormalizedErrorMessage(
          error,
          'Unable to send verification code. Please check your email and try again.',
        ),
      )
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const handleVerifyOtp = async (event) => {
    event.preventDefault()
    if (submittingRef.current) return
    if (!/^\d{6}$/.test(otp)) {
      setFormError('Enter the 6-digit verification code sent to your email.')
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setFormError('')

    try {
      const response = await api.post('/auth/register/otp/verify', {
        email: email.trim(),
        challengeId,
        otp,
      })
      setVerificationToken(response.data.verificationToken)
      setOtp('')
      setStep(3)
      toast.success('Email verified. Now create a password to finish signup.')
    } catch (error) {
      setFormError(
        getNormalizedErrorMessage(
          error,
          'Verification failed. Please check the code and try again.',
        ),
      )
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const handleCompleteRegistration = async (event) => {
    event.preventDefault()
    if (submittingRef.current) return

    const errors = validatePassword(password, confirmPassword)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setFieldErrors({})
    setFormError('')

    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        verificationToken,
      })
      setVerificationToken('')
      navigate('/dashboard', { replace: true })
    } catch (error) {
      const msg = getNormalizedErrorMessage(
        error,
        'Unable to create your account. Please try again.',
      )
      if (/expired|invalid|already been used|session/i.test(msg)) {
        setVerificationToken('')
        setStep(1)
      }
      setFormError(msg)
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <AuthHeader
        title="Create your account"
        description={
          step === 1
            ? 'Start managing your products and sales with ExpressInventory.'
            : step === 2
              ? 'Verify your email address to continue registration.'
              : 'Set a password to secure your new account.'
        }
      />

      {/* Compact 3-step progress indicator */}
      <ol
        aria-label="Registration steps"
        className="grid grid-cols-3 gap-2"
      >
        {STEPS.map((item) => {
          const isActive = step === item.id
          const isDone = step > item.id
          return (
            <li key={item.id} className="flex flex-col gap-1.5">
              <span
                className={cn(
                  'h-1.5 w-full rounded-full transition-colors duration-200',
                  isDone || isActive ? 'bg-primary' : 'bg-surface-muted',
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  'text-[11px] font-medium',
                  isActive
                    ? 'text-primary'
                    : isDone
                      ? 'text-foreground'
                      : 'text-muted-foreground',
                )}
              >
                {item.id}. {item.label}
              </span>
            </li>
          )
        })}
      </ol>

      {step === 1 && (
        <>
          <GoogleAuthButton label="Continue with Google" disabled={submitting} />
          <AuthDivider text="or continue with email" />

          <form className="flex flex-col gap-4" onSubmit={handleSendOtp} noValidate>
            <AuthError message={formError} />

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="register-name" required>
                Full name
              </Label>
              <Input
                id="register-name"
                name="name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setFieldErrors((prev) => ({ ...prev, name: '' }))
                  if (formError) setFormError('')
                }}
                placeholder="Your full name"
                autoComplete="name"
                maxLength={100}
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.name)}
                className="h-11"
              />
              {fieldErrors.name && (
                <span className="text-[12px] text-error">{fieldErrors.name}</span>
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
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setFieldErrors((prev) => ({ ...prev, email: '' }))
                  if (formError) setFormError('')
                }}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={submitting}
                aria-invalid={Boolean(fieldErrors.email)}
                className="h-11"
              />
              {fieldErrors.email && (
                <span className="text-[12px] text-error">{fieldErrors.email}</span>
              )}
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="mt-1 h-11 w-full text-[14px] font-medium"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? 'Sending code…' : 'Send verification code'}</span>
            </Button>
          </form>
        </>
      )}

      {step === 2 && (
        <form className="flex flex-col gap-4" onSubmit={handleVerifyOtp} noValidate>
          <AuthError message={formError} />

          <div className="rounded-md border border-border bg-surface-subtle/60 px-3.5 py-3 text-[13px] text-muted-foreground">
            <div className="flex items-center gap-2 font-medium text-foreground">
              <MailCheck className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Check your inbox</span>
            </div>
            <p className="mt-1 leading-relaxed">
              Enter the 6-digit verification code sent to{' '}
              <strong className="text-foreground">{maskedEmail}</strong>. The code expires in 5
              minutes.
            </p>
          </div>

          <div className="flex justify-center py-1">
            <OtpInput
              value={otp}
              onChange={(val) => {
                setOtp(val)
                if (formError) setFormError('')
              }}
              disabled={submitting}
            />
          </div>

          <Button
            type="submit"
            disabled={submitting || otp.length !== 6}
            className="h-11 w-full text-[14px] font-medium"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{submitting ? 'Verifying…' : 'Verify email'}</span>
          </Button>

          <div className="flex items-center justify-between gap-2 pt-1 text-[13px]">
            <button
              type="button"
              onClick={resetToStep1}
              disabled={submitting}
              className="inline-flex items-center gap-1 rounded-sm font-medium text-muted-foreground ei-transition hover:text-foreground ei-focus-ring disabled:opacity-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Change email</span>
            </button>

            <button
              type="button"
              onClick={handleSendOtp}
              disabled={submitting || resendCountdown > 0}
              className="rounded-sm font-medium text-primary ei-transition hover:text-primary-hover ei-focus-ring disabled:text-muted-foreground disabled:opacity-70"
            >
              {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : 'Resend code'}
            </button>
          </div>
        </form>
      )}

      {step === 3 && (
        <form className="flex flex-col gap-4" onSubmit={handleCompleteRegistration} noValidate>
          <AuthError message={formError} />

          <div className="flex items-center justify-between rounded-sm border border-success-border bg-success-subtle px-3 py-2 text-[12px] text-success">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{email.trim()} verified</span>
            </span>
            <button
              type="button"
              onClick={resetToStep1}
              disabled={submitting}
              className="font-medium underline underline-offset-2 hover:opacity-80"
            >
              Change
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="register-password" required>
              Password
            </Label>
            <PasswordInput
              id="register-password"
              name="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setFieldErrors((prev) => ({ ...prev, password: '' }))
                if (formError) setFormError('')
              }}
              placeholder="Create a password"
              autoComplete="new-password"
              disabled={submitting}
              error={fieldErrors.password}
            />
            {fieldErrors.password ? (
              <span className="text-[12px] text-error">{fieldErrors.password}</span>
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
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value)
                setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }))
                if (formError) setFormError('')
              }}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              disabled={submitting}
              error={fieldErrors.confirmPassword}
            />
            {fieldErrors.confirmPassword && (
              <span className="text-[12px] text-error">{fieldErrors.confirmPassword}</span>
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
      )}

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
