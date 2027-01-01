import { useNavigate } from 'react-router-dom'
import { LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { useAuth } from '@/context/useAuth'
import { useTheme } from '@/context/useTheme'
import PaymentSettingsCard from '@/components/settings/PaymentSettingsCard'
import SecuritySettingsCard from '@/components/settings/SecuritySettingsCard'
import DemoSettingsCard from '@/components/settings/DemoSettingsCard'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'
import { cn } from '@/lib/utils'

const themeOptions = [
  { value: 'light', label: 'Light', description: 'Bright surfaces for well-lit workspaces.', icon: Sun },
  { value: 'dark', label: 'Dark', description: 'Dim surfaces for low-light environments.', icon: Moon },
  { value: 'system', label: 'System', description: 'Match your device appearance setting.', icon: Monitor },
]

function getInitials(name) {
  if (!name || typeof name !== 'string') return 'U'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

/**
 * Account settings page displaying only real AuthContext details,
 * theme preference controls, and session sign-out.
 */
function UserSettings() {
  const navigate = useNavigate()
  const { logout, user } = useAuth()
  const { theme, setTheme } = useTheme()

  const displayName = user?.name?.trim() || 'Signed-in user'
  const displayEmail = user?.email || 'Not available'
  const authProvider = user?.authProvider === 'GOOGLE' ? 'Google' : 'Email and password'
  const avatarInitials = getInitials(user?.name)

  const handleLogout = async () => {
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <div className="flex flex-col gap-0.5">
        <h1 className="ei-page-heading">Settings</h1>
        <p className="text-[14px] text-muted-foreground">
          Review your account details, appearance preference and active session.
        </p>
      </div>

      {/* Account details */}
      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>
            Details for the account currently signed in to ExpressInventory.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-[15px] font-semibold text-primary"
            >
              {avatarInitials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-semibold text-foreground">{displayName}</p>
              <p className="truncate text-[13px] text-muted-foreground">{displayEmail}</p>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-4 border-t border-border pt-4 text-[13px] sm:grid-cols-2">
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">Account ID</dt>
              <dd className="font-medium text-foreground tabular-nums">{user?.userId ?? '—'}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">Sign-in method</dt>
              <dd className="font-medium text-foreground">{authProvider}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Security & Password management */}
      <SecuritySettingsCard />

      {/* Payment Settings (Cash & UPI) */}
      <PaymentSettingsCard />

      {/* Guided Product Demo & Tutorials */}
      <DemoSettingsCard />

      {/* Theme preference */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>
            Choose how ExpressInventory looks on this browser.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            role="radiogroup"
            aria-label="Theme preference"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          >
            {themeOptions.map((option) => {
              const Icon = option.icon
              const selected = theme === option.value

              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTheme(option.value)}
                  className={cn(
                    'flex flex-col items-start gap-1.5 rounded-md border p-3.5 text-left',
                    'ei-transition ei-focus-ring hover:border-border-strong',
                    selected
                      ? 'border-primary bg-primary-subtle/50'
                      : 'border-border bg-surface',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Icon
                      className={cn('h-4 w-4', selected ? 'text-primary' : 'text-muted-foreground')}
                      aria-hidden="true"
                    />
                    <span className="text-[14px] font-medium text-foreground">{option.label}</span>
                  </div>
                  <span className="text-[12px] leading-snug text-muted-foreground">
                    {option.description}
                  </span>
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Session sign-out */}
      <Card>
        <CardHeader>
          <CardTitle>Session</CardTitle>
          <CardDescription>
            Sign out from this browser session when you are finished.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive-outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

export default UserSettings
