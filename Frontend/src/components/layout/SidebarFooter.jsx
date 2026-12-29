import { cn } from '@/lib/utils'
import { UserMenu } from './UserMenu'

/**
 * Bottom sidebar section containing the authenticated user profile menu.
 */
function SidebarFooter({ collapsed = false, onNavigate }) {
  return (
    <div
      className={cn(
        'shrink-0 border-t border-border py-2.5',
        collapsed ? 'px-2' : 'px-2.5',
      )}
    >
      <UserMenu collapsed={collapsed} onNavigate={onNavigate} />
    </div>
  )
}

export { SidebarFooter }
