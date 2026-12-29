import { useNavigate } from 'react-router-dom'
import {
  ChevronsUpDown,
  LogOut,
  Monitor,
  Moon,
  Settings,
  Sun,
} from 'lucide-react'
import { useAuth } from '@/context/useAuth'
import { useTheme } from '@/context/useTheme'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui'
import { cn } from '@/lib/utils'

function getInitials(name) {
  if (!name || typeof name !== 'string') return 'U'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

const themeOptions = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

/**
 * Authenticated user profile dropdown showing real AuthContext user details,
 * account settings navigation, theme preference, and logout.
 */
function UserMenu({ collapsed = false, onNavigate }) {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()

  const displayName = user?.name?.trim() || 'Account'
  const displayEmail = user?.email || ''
  const avatarUrl = user?.avatarUrl || user?.picture || null
  const initials = getInitials(user?.name)

  const handleSettings = () => {
    onNavigate?.()
    navigate('/settings')
  }

  const handleLogout = async () => {
    onNavigate?.()
    await logout()
    navigate('/', { replace: true })
  }

  const triggerButton = (
    <button
      type="button"
      aria-label={collapsed ? `Account menu for ${displayName}` : undefined}
      className={cn(
        'flex w-full items-center rounded-sm text-left ei-transition ei-focus-ring',
        'hover:bg-surface-subtle',
        collapsed ? 'mx-auto h-10 w-10 justify-center p-0' : 'gap-2.5 px-2 py-2',
      )}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt=""
          className="h-8 w-8 shrink-0 rounded-full border border-border object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-[12px] font-semibold text-primary"
        >
          {initials}
        </span>
      )}

      {!collapsed && (
        <>
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-[13px] font-medium text-foreground">{displayName}</span>
            <span className="truncate text-[12px] text-muted-foreground">
              {displayEmail || 'My account'}
            </span>
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </>
      )}
    </button>
  )

  return (
    <DropdownMenu>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>{triggerButton}</DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="right">{displayName}</TooltipContent>
        </Tooltip>
      ) : (
        <DropdownMenuTrigger asChild>{triggerButton}</DropdownMenuTrigger>
      )}

      <DropdownMenuContent
        side={collapsed ? 'right' : 'top'}
        align={collapsed ? 'end' : 'start'}
        sideOffset={8}
        className="w-56"
      >
        <DropdownMenuLabel className="flex flex-col gap-0.5 py-2">
          <span className="truncate text-[13px] font-medium text-foreground">{displayName}</span>
          {displayEmail && (
            <span className="truncate text-[12px] font-normal text-muted-foreground">
              {displayEmail}
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={handleSettings}>
          <Settings />
          <span>Account settings</span>
        </DropdownMenuItem>

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-muted-foreground" />
            ) : theme === 'system' ? (
              <Monitor className="h-4 w-4 text-muted-foreground" />
            ) : (
              <Sun className="h-4 w-4 text-muted-foreground" />
            )}
            <span>Theme</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-40">
            {themeOptions.map((option) => {
              const OptionIcon = option.icon
              const selected = theme === option.value
              return (
                <DropdownMenuItem
                  key={option.value}
                  onSelect={() => setTheme(option.value)}
                  className={cn(selected && 'bg-primary-subtle font-medium text-primary')}
                >
                  <OptionIcon />
                  <span>{option.label}</span>
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSeparator />

        <DropdownMenuItem destructive onSelect={handleLogout}>
          <LogOut />
          <span>Logout</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { UserMenu }
