import { Link } from 'react-router-dom'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Plus, Store, X } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'
import { SidebarNavigation } from './SidebarNavigation'
import { SidebarFooter } from './SidebarFooter'

/**
 * Accessible slide-over navigation drawer for tablet and mobile viewports.
 * Built on Radix Dialog for focus trapping, Escape dismissal, and scroll locking.
 */
function MobileSidebar({ open, onOpenChange }) {
  const closeDrawer = () => onOpenChange(false)

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn(
            'fixed inset-0 z-50 bg-overlay lg:hidden',
            'ei-transition data-[state=closed]:opacity-0 data-[state=open]:opacity-100',
          )}
        />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            'fixed inset-y-0 left-0 z-[55] flex w-[272px] max-w-[85vw] flex-col lg:hidden',
            'border-r border-border bg-surface text-foreground shadow-dialog',
            'focus:outline-none',
          )}
        >
          <DialogPrimitive.Title className="sr-only">
            Workspace navigation
          </DialogPrimitive.Title>

          {/* Drawer brand header */}
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
            <Link
              to="/dashboard"
              onClick={closeDrawer}
              className="flex min-w-0 items-center gap-2.5 rounded-sm ei-focus-ring"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Store className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-foreground">
                ExpressInventory
              </span>
            </Link>

            <DialogPrimitive.Close
              aria-label="Close navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-muted-foreground ei-transition hover:bg-surface-subtle hover:text-foreground ei-focus-ring"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>

          {/* Primary action */}
          <div className="shrink-0 px-3 pt-3">
            <Button asChild size="lg" className="w-full justify-center">
              <Link to="/sales" onClick={closeDrawer}>
                <Plus strokeWidth={2.25} />
                <span>New sale</span>
              </Link>
            </Button>
          </div>

          {/* Links */}
          <SidebarNavigation onNavigate={closeDrawer} />

          {/* Profile & logout */}
          <SidebarFooter onNavigate={closeDrawer} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export { MobileSidebar }
