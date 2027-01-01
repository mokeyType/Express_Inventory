import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, QrCode } from 'lucide-react'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Input,
  Label,
  Skeleton,
} from '@/components/ui'
import { isAbortError } from '@/services/salesService'
import { paymentSettingsService } from '@/services/paymentSettingsService'

const UPI_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,64}$/

function PaymentSettingsCard() {
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [upiId, setUpiId] = useState('')
  const [payeeName, setPayeeName] = useState('')
  const [upiEnabled, setUpiEnabled] = useState(false)
  const [configured, setConfigured] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setLoading(true)
      setLoadError('')
      try {
        const data = await paymentSettingsService.getSettings({ signal: controller.signal })
        setUpiId(data?.upiId || '')
        setPayeeName(data?.payeeName || '')
        setUpiEnabled(Boolean(data?.upiEnabled))
        setConfigured(Boolean(data?.configured))
      } catch (error) {
        if (!isAbortError(error)) {
          setLoadError(error?.message || 'Unable to load payment settings.')
        }
      } finally {
        setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (saving) return

    const trimmedUpi = upiId.trim()
    const trimmedName = payeeName.trim()

    if (trimmedUpi && !UPI_REGEX.test(trimmedUpi)) {
      setFormError('Invalid UPI ID format. Example: shopname@okicici')
      return
    }
    if (upiEnabled && !trimmedUpi) {
      setFormError('Enter a valid UPI ID before enabling UPI payments.')
      return
    }
    if (upiEnabled && !trimmedName) {
      setFormError('Enter your payee or business name before enabling UPI payments.')
      return
    }

    setSaving(true)
    setFormError('')
    try {
      const updated = await paymentSettingsService.updateSettings({
        upiId: trimmedUpi || null,
        payeeName: trimmedName || null,
        upiEnabled,
      })
      setUpiId(updated?.upiId || '')
      setPayeeName(updated?.payeeName || '')
      setUpiEnabled(Boolean(updated?.upiEnabled))
      setConfigured(Boolean(updated?.configured))
      toast.success('Payment settings saved')
    } catch (error) {
      setFormError(error?.message || 'Unable to save payment settings.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card data-tour="settings-payment">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Payment settings (UPI)</span>
            </CardTitle>
            <CardDescription>
              Configure your own UPI ID to generate amount-specific QR codes during checkout.
              Cash payments are always enabled.
            </CardDescription>
          </div>
          {!loading && !loadError && (
            <Badge variant={upiEnabled && configured ? 'success' : 'neutral'} dot>
              {upiEnabled && configured ? 'UPI active' : 'Cash only'}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-36" />
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-sm border border-error-border bg-error-subtle px-3 py-2.5 text-[13px] text-error"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="rounded-sm border border-border bg-surface-subtle/70 px-3.5 py-2.5 text-[12px] leading-relaxed text-muted-foreground">
              Payments are transferred directly to your UPI account. ExpressInventory does not
              process or automatically verify payments. Always check your bank or UPI application
              before confirming a sale.
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-sm border border-error-border bg-error-subtle px-3 py-2 text-[13px] text-error"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <Checkbox
                id="upi-enabled"
                checked={upiEnabled}
                onCheckedChange={(checked) => {
                  setUpiEnabled(Boolean(checked))
                  setFormError('')
                }}
                disabled={saving}
              />
              <Label htmlFor="upi-enabled" className="cursor-pointer font-medium">
                Enable UPI payments
              </Label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="upi-id" required={upiEnabled}>
                  UPI ID
                </Label>
                <Input
                  id="upi-id"
                  value={upiId}
                  maxLength={120}
                  disabled={saving}
                  onChange={(e) => {
                    setUpiId(e.target.value)
                    setFormError('')
                  }}
                  placeholder="shopname@okicici"
                />
                <span className="text-[12px] text-muted-foreground">
                  Format check only — verify your UPI ID carefully.
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="payee-name" required={upiEnabled}>
                  Payee or business name
                </Label>
                <Input
                  id="payee-name"
                  value={payeeName}
                  maxLength={120}
                  disabled={saving}
                  onChange={(e) => {
                    setPayeeName(e.target.value)
                    setFormError('')
                  }}
                  placeholder="Sharma General Store"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{saving ? 'Saving…' : 'Save payment settings'}</span>
              </Button>
              {configured && upiEnabled && (
                <span className="inline-flex items-center gap-1.5 text-[12px] text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Ready for UPI QR checkout
                </span>
              )}
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

export default PaymentSettingsCard
