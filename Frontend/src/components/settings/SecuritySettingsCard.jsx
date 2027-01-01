import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, KeyRound, Loader2, ShieldCheck } from 'lucide-react'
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
import { getGoogleAuthUrl } from '@/components/auth/authUtils'
import { authSecurityService } from '@/services/authSecurityService'
import { isAbortError } from '@/services/salesService'

const MIN_PASSWORD_LENGTH = 15
const MAX_PASSWORD_UTF8_BYTES = 72

function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length
}

function validateNewPassword(newPassword, confirmPassword) {
  const errors = {}
  if (!newPassword) {
    errors.newPassword = 'New password is required.'
  } else if (newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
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
  const [status, setStatus] = useState({
    hasPassword: false,
    googleConnected: false,
    recentGoogleAuth: false,
  })

  const [formOpen, setFormOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const resetForm = useCallback(() => {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setFieldErrors({})
    setApiError('')
    setFormOpen(false)
  }, [])

  const fetchSecurityStatus = useCallback(async (signal) => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await authSecurityService.getSecurityStatus({ signal })
      setStatus({
        hasPassword: Boolean(data?.hasPassword),
        googleConnected: Boolean(data?.googleConnected),
        recentGoogleAuth: Boolean(data?.recentGoogleAuth),
      })
    } catch (error) {
      if (!isAbortError(error)) {
        setLoadError(error?.message || 'Unable to load security settings.')
      }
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
          recentGoogleAuth: Boolean(data?.recentGoogleAuth),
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

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const errors = validateNewPassword(newPassword, confirmPassword)
    if (status.hasPassword && !currentPassword) {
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
      if (status.hasPassword) {
        await authSecurityService.changePassword({
          currentPassword,
          newPassword,
          confirmPassword,
        })
        toast.success('Password updated successfully. Earlier sessions have been invalidated.')
      } else {
        await authSecurityService.setPassword({
          newPassword,
          confirmPassword,
        })
        toast.success('Password created. You can now sign in with email and password or Google.')
      }

      resetForm()
      await fetchSecurityStatus()
    } catch (error) {
      setApiError(error?.message || 'Unable to update your password. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReauthGoogle = () => {
    window.location.href = getGoogleAuthUrl()
  }

  return (
    <Card>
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
            <Button variant="outline" size="sm" onClick={() => fetchSecurityStatus()}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            {/* Password section */}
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

                {!formOpen && (
                  <Button
                    variant={status.hasPassword ? 'outline' : 'default'}
                    size="sm"
                    onClick={() => {
                      setApiError('')
                      setFieldErrors({})
                      setFormOpen(true)
                    }}
                  >
                    {status.hasPassword ? 'Update Password' : 'Create Password'}
                  </Button>
                )}
              </div>

              {formOpen && (
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="flex flex-col gap-4 border-t border-border pt-4"
                >
                  {!status.hasPassword && !status.recentGoogleAuth && (
                    <div
                      role="status"
                      className="flex flex-col gap-2 rounded-sm border border-warning-border bg-warning-subtle px-3 py-2.5 text-[12px] text-foreground sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span>
                        For your security, please sign in with Google again before creating a
                        password.
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="self-start bg-surface sm:self-auto"
                        onClick={handleReauthGoogle}
                      >
                        Re-authenticate with Google
                      </Button>
                    </div>
                  )}

                  {apiError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-sm border border-error-border bg-error-subtle px-3 py-2 text-[13px] text-error"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{apiError}</span>
                    </div>
                  )}

                  {status.hasPassword && (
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
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="new-password" required>
                        New password
                      </Label>
                      <PasswordInput
                        id="new-password"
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
                        placeholder="At least 15 characters"
                        className="h-10"
                      />
                      {fieldErrors.newPassword ? (
                        <span id="new-password-error" className="text-[12px] text-error">
                          {fieldErrors.newPassword}
                        </span>
                      ) : (
                        <span className="text-[12px] text-muted-foreground">
                          Minimum {MIN_PASSWORD_LENGTH} characters (spaces and symbols allowed).
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="confirm-password" required>
                        {status.hasPassword ? 'Confirm new password' : 'Confirm password'}
                      </Label>
                      <PasswordInput
                        id="confirm-password"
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
                        <span id="confirm-password-error" className="text-[12px] text-error">
                          {fieldErrors.confirmPassword}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button type="submit" disabled={submitting}>
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      <span>
                        {submitting
                          ? 'Saving…'
                          : status.hasPassword
                            ? 'Update Password'
                            : 'Save Password'}
                      </span>
                    </Button>
                    <Button type="button" variant="outline" onClick={resetForm} disabled={submitting}>
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </div>

            {/* Google Account status */}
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
