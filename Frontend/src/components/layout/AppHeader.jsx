import { Link } from 'react-router-dom'
import { Clock, Menu, Monitor, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react'
import { usePendingSales } from '@/context/usePendingSales'
import { useTheme } from '@/context/useTheme'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui'
import { cn } from '@/lib/utils'
import { Breadcrumbs } from './Breadcrumbs'

const themeOptions = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

/**
 * Compact 56px application header with sidebar toggle, mobile menu trigger,
 * route-aware breadcrumbs, and theme preference menu.
 */
function AppHeader({ sidebarCollapsed, onToggleSidebar, onOpenMobileMenu }) {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const { summary: pendingSummary } = usePendingSales()

  const CurrentThemeIcon = resolvedTheme === 'dark' ? Moon : Sun

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        {/* Mobile drawer button */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          data-tour="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu className="h-[18px] w-[18px]" />
        </Button>

        {/* Desktop collapse/expand toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden lg:inline-flex"
              onClick={onToggleSidebar}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!sidebarCollapsed}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-[18px] w-[18px]" />
              ) : (
                <PanelLeftClose className="h-[18px] w-[18px]" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          </TooltipContent>
        </Tooltip>

        <div className="hidden h-4 w-px bg-border sm:block" aria-hidden="true" />

        <Breadcrumbs />
      </div>

      <div className="flex items-center gap-2">
        {pendingSummary.pendingCount > 0 && (
          <Button
            asChild
            variant="outline"
            size="sm"
            className={cn(
              pendingSummary.overdueCount > 0
                ? 'border-error-border bg-error-subtle text-error hover:bg-error-subtle'
                : 'border-warning-border bg-warning-subtle text-foreground hover:bg-warning-subtle',
            )}
          >
            <Link to="/pending-sales" aria-label={`Review ${pendingSummary.pendingCount} pending sales`}>
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                {pendingSummary.pendingCount} pending
              </span>
            </Link>
          </Button>
        )}

        {/* Theme switcher */}
        <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Change theme"
          >
            <CurrentThemeIcon className="h-[18px] w-[18px]" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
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
        </DropdownMenuContent>
      </DropdownMenu>
      </div>
    </header>
  )
}

export { AppHeader }
