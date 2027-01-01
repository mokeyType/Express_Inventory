import { useState } from 'react'
import { Clock, Compass, Loader2, Play, ShieldCheck, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui'
import { useAuth } from '@/context/useAuth'
import { preferencesService } from '@/services/preferencesService'
import { DEMO_DURATION_LABEL, TOUR_STEPS } from './tourSteps'

/**
 * Shown at most once per fresh login when the user's database demo preference is ON.
 * Never alters the saved preference unless "Don't show this again" is explicitly checked.
 */
export function WelcomeDemoModal({ open, onOpenChange, onStartDemo }) {
  const { updateUserDemoPreference } = useAuth()
  const [dontShowAgain, setDontShowAgain] = useState(false)
  const [saving, setSaving] = useState(false)

  const persistIfRequested = async () => {
    if (!dontShowAgain) return true
    setSaving(true)
    try {
      const updated = await preferencesService.updateDemoPreference(false)
      updateUserDemoPreference(updated?.showDemoOnLogin ?? false)
      toast.success('Demo invitation turned off for future logins.')
      return true
    } catch (error) {
      toast.error(error?.message || 'Unable to save your demo preference.')
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleSkip = async () => {
    if (saving) return
    const ok = await persistIfRequested()
    if (!ok) return
    setDontShowAgain(false)
    onOpenChange(false)
  }

  const handleStart = async () => {
    if (saving) return
    const ok = await persistIfRequested()
    if (!ok) return
    setDontShowAgain(false)
    onStartDemo()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) {
          if (!next) setDontShowAgain(false)
          onOpenChange(next)
        }
      }}
    >
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-primary-subtle text-primary">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle className="text-[20px]">Welcome to ExpressInventory!</DialogTitle>
          <DialogDescription className="text-[14px] leading-relaxed">
            Learn how to manage your inventory, create sales, accept payments and track your
            business performance with a quick guided tour.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2.5 py-2">
          <div className="flex items-center gap-2 rounded-md border border-border bg-surface-subtle px-3 py-2 text-[12px] text-muted-foreground">
            <Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{DEMO_DURATION_LABEL}</span>
          </div>
          <div className="flex items-center gap-2 rounded-md border border-border bg-surface-subtle px-3 py-2 text-[12px] text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Read-only · No real data</span>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-border px-3 py-2.5 text-[12px] text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>{TOUR_STEPS.length} quick steps across Dashboard, Products, Sales, Payments &amp; Settings.</span>
        </div>

        <label className="mt-1 flex cursor-pointer select-none items-center gap-2.5 text-[13px] text-muted-foreground">
          <Checkbox
            id="demo-dont-show-again"
            checked={dontShowAgain}
            disabled={saving}
            onCheckedChange={(checked) => setDontShowAgain(checked === true)}
          />
          <span>Don&apos;t show this again</span>
        </label>

        <DialogFooter className="mt-2 gap-2 sm:gap-2">
          <Button variant="outline" onClick={handleSkip} disabled={saving}>
            {saving && dontShowAgain ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>Skip for now</span>
          </Button>
          <Button onClick={handleStart} disabled={saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Start Demo</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
