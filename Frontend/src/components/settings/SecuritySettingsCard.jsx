import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, KeyRound, Loader2, MailCheck, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Skeleton,
} from '@/components/ui'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { OtpInput } from './OtpInput'
import { authSecurityService } from '@/services/authSecurityService'
import { isAbortError } from '@/services/salesService'
import { getRetryAfterSeconds } from '@/lib/errors'

const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 72
const MAX_PASSWORD_UTF8_BYTES = 72

function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length
}

function validateNewPassword(newPassword, confirmPassword) {
  const errors = {}
  if (!newPassword) {
    errors.newPassword = 'New password is required.'
  } else if (newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.`
  } else if (getUtf8ByteLength(newPassword) > MAX_PASSWORD_UTF8_BYTES) {
    errors.newPassword = `Password must not exceed ${MAX_PASSWORD_UTF8_BYTES} bytes.`
  } else if (!newPassword.trim()) {
    errors.newPassword = 'Password cannot consist only of spaces.'
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your new password.'
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

function SecuritySettingsCard() {
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [status, setStatus] = useState({ hasPassword: false, googleConnected: false })

  // Shared OTP verification flow for both Create Password and Update Password: 'idle' | 'otp' | 'form'
  const [flowStep, setFlowStep] = useState('idle')
  const [challengeId, setChallengeId] = useState('')
  const [maskedEmail, setMaskedEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resendCountdown, setResendCountdown] = useState(0)
  // Kept strictly in component memory — never written to storage.
  const [verificationToken, setVerificationToken] = useState('')

  // Update password field
  const [currentPassword, setCurrentPassword] = useState('')

  // Shared new password fields
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const clearAllSensitiveState = useCallback(() => {
    setFlowStep('idle')
    setChallengeId('')
    setMaskedEmail('')
    setOtp('')
    setResendCountdown(0)
    setVerificationToken('')
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setFieldErrors({})
    setApiError('')
  }, [])

  const fetchSecurityStatus = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await authSecurityService.getSecurityStatus()
      setStatus({
        hasPassword: Boolean(data?.hasPassword),
        googleConnected: Boolean(data?.googleConnected),
      })
    } catch (error) {
      setLoadError(error?.message || 'Unable to load security settings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadInitial() {
      try {
        const data = await authSecurityService.getSecurityStatus({ signal: controller.signal })
        if (!active) return
        setStatus({
          hasPassword: Boolean(data?.hasPassword),
          googleConnected: Boolean(data?.googleConnected),
        })
        setLoadError('')
      } catch (error) {
        if (!isAbortError(error) && active) {
          setLoadError(error?.message || 'Unable to load security settings.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadInitial()
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  // Countdown timer for OTP resend cooldown
  useEffect(() => {
    if (resendCountdown <= 0) return undefined
    const timer = window.setInterval(() => {
      setResendCountdown((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendCountdown])

  const handleSendOtp = async () => {
    if (submitting) return
    setSubmitting(true)
    setApiError('')
    setOtp('')
    try {
      const res = await authSecurityService.sendPasswordOtp()
      setChallengeId(res.challengeId)
      setMaskedEmail(res.maskedEmail || 'your email')
      setResendCountdown(Number(res.resendAfter ?? 60))
      setFlowStep('otp')
      toast.success(`Verification code sent to ${res.maskedEmail || 'your registered email'}`)
    } catch (error) {
      const retryAfter = getRetryAfterSeconds(error)
      if (retryAfter > 0) {
        setResendCountdown(retryAfter)
      }
      setApiError(error?.message || 'Unable to send verification code.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerifyOtp = async (event) => {
    event.preventDefault()
    if (submitting) return
    if (!/^\d{6}$/.test(otp)) {
      setApiError('Enter the 6-digit verification code sent to your email.')
      return
    }

    setSubmitting(true)
    setApiError('')
    try {
      const res = await authSecurityService.verifyPasswordOtp({ challengeId, otp })
      setVerificationToken(res.verificationToken)
      setOtp('')
      setFlowStep('form')
      toast.success(
        status.hasPassword
          ? 'Email verified. You can now update your password.'
          : 'Email verified. You can now create your password.',
      )
    } catch (error) {
      setApiError(error?.message || 'Verification failed. Please check the code and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSetPassword = async (event) => {
    event.preventDefault()
    if (submitting) return

    const errors = validateNewPassword(newPassword, confirmPassword)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setSubmitting(true)
    setFieldErrors({})
    setApiError('')
    try {
      await authSecurityService.setPassword({
        newPassword,
        confirmPassword,
        verificationToken,
      })
      clearAllSensitiveState()
      toast.success('Password created. You can now sign in with email and password or Google.')
      await fetchSecurityStatus()
    } catch (error) {
      const msg = error?.message || 'Unable to create password.'
      if (/expired|invalid|already been used/i.test(msg)) {
        // Token expired or consumed — restart verification cleanly
        setVerificationToken('')
        setFlowStep('idle')
      }
      setApiError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleChangePassword = async (event) => {
    event.preventDefault()
    if (submitting) return

    const errors = validateNewPassword(newPassword, confirmPassword)
    if (!currentPassword) {
      errors.currentPassword = 'Current password is required.'
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setSubmitting(true)
    setFieldErrors({})
    setApiError('')
    try {
      await authSecurityService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
        verificationToken,
      })
      clearAllSensitiveState()
      toast.success('Password updated successfully. Earlier sessions have been invalidated.')
      await fetchSecurityStatus()
    } catch (error) {
      const msg = error?.message || 'Unable to update password.'
      if (/expired|invalid|already been used/i.test(msg)) {
        setVerificationToken('')
        setFlowStep('idle')
      }
      setApiError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card data-tour="settings-security">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Security</span>
        </CardTitle>
        <CardDescription>
          Manage how you sign in to your ExpressInventory account.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        {loading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-sm border border-error-border bg-error-subtle px-3.5 py-3 text-[13px] text-error sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{loadError}</span>
            </div>
            <Button variant="outline" size="sm" onClick={fetchSecurityStatus}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-4 rounded-md border border-border p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <h3 className="text-[14px] font-semibold text-foreground">Password</h3>
                  </div>
                  <p className="text-[13px] text-muted-foreground">
                    {status.hasPassword
                      ? 'Update your existing account password.'
                      : 'Create a password to sign in using your email address.'}
                  </p>
                </div>

                {flowStep === 'idle' && (
                  <Button
                    variant={status.hasPassword ? 'outline' : 'default'}
                    size="sm"
                    onClick={handleSendOtp}
                    disabled={submitting}
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    <span>
                      {submitting
                        ? 'Sending code…'
                        : status.hasPassword
                          ? 'Update Password'
                          : 'Create Password'}
                    </span>
                  </Button>
                )}
              </div>

              {apiError && flowStep === 'idle' && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-sm border border-error-border bg-error-subtle px-3 py-2 text-[13px] text-error"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{apiError}</span>
                </div>
              )}

              {/* Step 2: Verify Email via 6-digit OTP (Create & Update Password) */}
              {flowStep === 'otp' && (
                <form
                  onSubmit={handleVerifyOtp}
                  className="flex flex-col gap-4 border-t border-border pt-4"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-[14px] font-medium text-foreground">
                      <MailCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                      <span>Verify your email</span>
                    </div>
                    <p className="text-[13px] text-muted-foreground">
                      Enter the 6-digit verification code sent to{' '}
                      <strong className="text-foreground">{maskedEmail}</strong>. The code expires
                      in 5 minutes.
                    </p>
                  </div>

                  {apiError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-sm border border-error-border bg-error-subtle px-3 py-2 text-[13px] text-error"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{apiError}</span>
                    </div>
                  )}

                  <OtpInput value={otp} onChange={(val) => { setOtp(val); setApiError('') }} disabled={submitting} />

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button type="submit" disabled={submitting || otp.length !== 6}>
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      <span>{submitting ? 'Verifying…' : 'Verify Code'}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={submitting || resendCountdown > 0}
                      onClick={handleSendOtp}
                    >
                      {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : 'Resend Code'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={submitting}
                      onClick={clearAllSensitiveState}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}

              {/* Step 3: Create Password after OTP verification */}
              {!status.hasPassword && flowStep === 'form' && (
                <form
                  onSubmit={handleSetPassword}
                  noValidate
                  className="flex flex-col gap-4 border-t border-border pt-4"
                >
                  <div className="inline-flex w-fit items-center gap-1.5 rounded-sm border border-success-border bg-success-subtle px-2.5 py-1 text-[12px] font-medium text-success">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Email verified</span>
                  </div>

                  {apiError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-sm border border-error-border bg-error-subtle px-3 py-2 text-[13px] text-error"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{apiError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="set-new-password" required>
                        New password
                      </Label>
                      <PasswordInput
                        id="set-new-password"
                        name="newPassword"
                        autoComplete="new-password"
                        value={newPassword}
                        disabled={submitting}
                        error={fieldErrors.newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value)
                          setFieldErrors((prev) => ({ ...prev, newPassword: '' }))
                          setApiError('')
                        }}
                        placeholder="8 to 72 characters"
                        className="h-10"
                      />
                      {fieldErrors.newPassword ? (
                        <span id="set-new-password-error" className="text-[12px] text-error">
                          {fieldErrors.newPassword}
                        </span>
                      ) : (
                        <span className="text-[12px] text-muted-foreground">
                          Use {MIN_PASSWORD_LENGTH} to {MAX_PASSWORD_LENGTH} characters (spaces and symbols allowed).
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="set-confirm-password" required>
                        Confirm password
                      </Label>
                      <PasswordInput
                        id="set-confirm-password"
                        name="confirmPassword"
                        autoComplete="new-password"
                        value={confirmPassword}
                        disabled={submitting}
                        error={fieldErrors.confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value)
                          setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }))
                          setApiError('')
                        }}
                        placeholder="Re-enter your new password"
                        className="h-10"
                      />
                      {fieldErrors.confirmPassword && (
                        <span id="set-confirm-password-error" className="text-[12px] text-error">
                          {fieldErrors.confirmPassword}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button type="submit" disabled={submitting}>
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      <span>{submitting ? 'Saving…' : 'Save Password'}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={clearAllSensitiveState}
                      disabled={submitting}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}

              {/* Step 3: Update Password after OTP verification */}
              {status.hasPassword && flowStep === 'form' && (
                <form
                  onSubmit={handleChangePassword}
                  noValidate
                  className="flex flex-col gap-4 border-t border-border pt-4"
                >
                  <div className="inline-flex w-fit items-center gap-1.5 rounded-sm border border-success-border bg-success-subtle px-2.5 py-1 text-[12px] font-medium text-success">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Email verified</span>
                  </div>

                  {apiError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-sm border border-error-border bg-error-subtle px-3 py-2 text-[13px] text-error"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{apiError}</span>
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="current-password" required>
                      Current password
                    </Label>
                    <PasswordInput
                      id="current-password"
                      name="currentPassword"
                      autoComplete="current-password"
                      value={currentPassword}
                      disabled={submitting}
                      error={fieldErrors.currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value)
                        setFieldErrors((prev) => ({ ...prev, currentPassword: '' }))
                        setApiError('')
                      }}
                      placeholder="Enter your current password"
                      className="h-10"
                    />
                    {fieldErrors.currentPassword && (
                      <span id="current-password-error" className="text-[12px] text-error">
                        {fieldErrors.currentPassword}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="update-new-password" required>
                        New password
                      </Label>
                      <PasswordInput
                        id="update-new-password"
                        name="newPassword"
                        autoComplete="new-password"
                        value={newPassword}
                        disabled={submitting}
                        error={fieldErrors.newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value)
                          setFieldErrors((prev) => ({ ...prev, newPassword: '' }))
                          setApiError('')
                        }}
                        placeholder="8 to 72 characters"
                        className="h-10"
                      />
                      {fieldErrors.newPassword ? (
                        <span id="update-new-password-error" className="text-[12px] text-error">
                          {fieldErrors.newPassword}
                        </span>
                      ) : (
                        <span className="text-[12px] text-muted-foreground">
                          Use {MIN_PASSWORD_LENGTH} to {MAX_PASSWORD_LENGTH} characters (spaces and symbols allowed).
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="update-confirm-password" required>
                        Confirm new password
                      </Label>
                      <PasswordInput
                        id="update-confirm-password"
                        name="confirmPassword"
                        autoComplete="new-password"
                        value={confirmPassword}
                        disabled={submitting}
                        error={fieldErrors.confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value)
                          setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }))
                          setApiError('')
                        }}
                        placeholder="Re-enter your new password"
                        className="h-10"
                      />
                      {fieldErrors.confirmPassword && (
                        <span id="update-confirm-password-error" className="text-[12px] text-error">
                          {fieldErrors.confirmPassword}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button type="submit" disabled={submitting}>
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      <span>{submitting ? 'Updating…' : 'Update Password'}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={clearAllSensitiveState}
                      disabled={submitting}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </div>

            {status.googleConnected && (
              <div className="flex items-center justify-between gap-3 rounded-md border border-border p-4">
                <div className="flex flex-col gap-0.5">
                  <h3 className="text-[14px] font-semibold text-foreground">Google Account</h3>
                  <p className="text-[13px] text-muted-foreground">
                    You can sign in using your linked Google account.
                  </p>
                </div>
                <Badge variant="success" dot className="shrink-0">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  <span>Connected</span>
                </Badge>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

export default SecuritySettingsCard
