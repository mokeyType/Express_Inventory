import { Link } from 'react-router-dom'
import { Plus, Store } from 'lucide-react'
import { Button, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui'
import { cn } from '@/lib/utils'
import { SidebarNavigation } from './SidebarNavigation'
import { SidebarFooter } from './SidebarFooter'

/**
 * Persistent desktop sidebar with brand header, primary "+ New sale" CTA,
 * grouped workspace navigation, and authenticated user footer.
 */
function AppSidebar({ collapsed }) {
  return (
    <aside
      aria-label="Sidebar"
      data-tour="sidebar-nav"
      className={cn(
        'hidden lg:flex lg:flex-col sticky top-0 h-screen shrink-0',
        'border-r border-border bg-surface text-foreground',
        'transition-[width] duration-[180ms] ease-[cubic-bezier(0.2,0,0,1)]',
        collapsed ? 'w-[68px]' : 'w-[236px]',
      )}
    >
      {/* Brand header */}
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-border',
          collapsed ? 'justify-center px-2' : 'px-4',
        )}
      >
        <Link
          to="/dashboard"
          aria-label="ExpressInventory"
          className="flex min-w-0 items-center gap-2.5 rounded-sm ei-focus-ring"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Store className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
          </span>
          {!collapsed && (
            <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-foreground">
              ExpressInventory
            </span>
          )}
        </Link>
      </div>

      {/* Primary frequent action */}
      <div className={cn('shrink-0 pt-3', collapsed ? 'px-2' : 'px-3')}>
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button asChild size="icon" className="mx-auto flex w-10 h-10">
                <Link to="/sales" aria-label="New sale">
                  <Plus strokeWidth={2.25} />
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">New sale</TooltipContent>
          </Tooltip>
        ) : (
          <Button asChild className="w-full justify-center">
            <Link to="/sales">
              <Plus strokeWidth={2.25} />
              <span>New sale</span>
            </Link>
          </Button>
        )}
      </div>

      {/* Grouped nav links */}
      <SidebarNavigation collapsed={collapsed} />

      {/* User profile & logout */}
      <SidebarFooter collapsed={collapsed} />
    </aside>
  )
}

export { AppSidebar }
