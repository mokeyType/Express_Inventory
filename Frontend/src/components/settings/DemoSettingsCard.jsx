import { useState } from 'react'
import { Compass, Loader2, Play } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { useAuth } from '@/context/useAuth'
import { useDemo } from '@/context/useDemo'
import { preferencesService } from '@/services/preferencesService'
import { cn } from '@/lib/utils'

/**
 * Permanent Demo & Tutorials settings section containing two independent controls:
 * 1. Show demo on login toggle (persisted in backend users table)
 * 2. Start Demo button (always available regardless of saved preference)
 */
function DemoSettingsCard() {
  const { user, updateUserDemoPreference } = useAuth()
  const { startTour, isTourActive } = useDemo()
  const [saving, setSaving] = useState(false)

  const enabled = user?.showDemoOnLogin !== false

  const handleToggle = async () => {
    if (saving) return
    const previous = enabled
    const next = !previous
    setSaving(true)
    try {
      const updated = await preferencesService.updateDemoPreference(next)
      const persisted = updated?.showDemoOnLogin ?? next
      updateUserDemoPreference(persisted)
      toast.success(
        persisted
          ? 'Demo invitation enabled for future logins.'
          : 'Demo invitation disabled for future logins.',
      )
    } catch (error) {
      updateUserDemoPreference(previous)
      toast.error(error?.message || 'Unable to update demo preference.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card id="demo-settings" data-tour="demo-settings" className="scroll-mt-20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Demo &amp; Tutorials</span>
        </CardTitle>
        <CardDescription>
          Control login tour invitations or replay the guided product walkthrough anytime.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {/* Control 1: Show demo on login */}
        <div
          data-tour="demo-settings-toggle"
          className="flex flex-col gap-3 rounded-md border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-col gap-0.5">
            <label
              htmlFor="show-demo-on-login-switch"
              className="text-[14px] font-semibold text-foreground"
            >
              Show demo on login
            </label>
            <p className="text-[13px] text-muted-foreground">
              Display the guided tour invitation whenever you sign in to ExpressInventory.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {saving && (
              <Loader2
                className="h-4 w-4 animate-spin text-muted-foreground"
                aria-label="Saving preference"
              />
            )}
            <button
              id="show-demo-on-login-switch"
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="Show demo on login"
              disabled={saving}
              onClick={handleToggle}
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent',
                'transition-colors duration-150 ei-focus-ring disabled:cursor-not-allowed disabled:opacity-60',
                enabled ? 'bg-primary' : 'bg-surface-muted border-border-strong',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none inline-block h-5 w-5 rounded-full bg-surface shadow-sm transition-transform duration-150',
                  enabled ? 'translate-x-5' : 'translate-x-0',
                )}
              />
            </button>
          </div>
        </div>

        {/* Control 2: Always-available manual Start Demo button */}
        <div className="flex flex-col gap-3 rounded-md border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-[14px] font-semibold text-foreground">Guided Product Tour</h3>
            <p className="text-[13px] text-muted-foreground">
              Explore ExpressInventory&apos;s features with a step-by-step guided tour.
            </p>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={startTour}
            disabled={isTourActive}
            className="self-start sm:self-center"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Start Demo</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default DemoSettingsCard
