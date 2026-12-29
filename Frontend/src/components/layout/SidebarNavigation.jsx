import { Link, useLocation } from 'react-router-dom'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui'
import { cn } from '@/lib/utils'
import { navGroups } from './navConfig'

/**
 * Grouped workspace navigation reused in both the desktop sidebar and mobile drawer.
 */
function SidebarNavigation({ collapsed = false, onNavigate }) {
  const { pathname, hash } = useLocation()

  return (
    <nav
      aria-label="Workspace navigation"
      className={cn('flex flex-1 flex-col gap-5 overflow-y-auto overflow-x-hidden py-3', collapsed ? 'px-2' : 'px-3')}
    >
      {navGroups.map((group, groupIndex) => (
        <div key={group.id} className="flex flex-col gap-1">
          {collapsed ? (
            groupIndex > 0 && <div className="mx-2 mb-1 h-px bg-border" aria-hidden="true" />
          ) : (
            <span className="px-2.5 pb-1 text-[12px] font-medium text-muted-foreground">
              {group.label}
            </span>
          )}

          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const Icon = item.icon
              const active = item.isActive(pathname, hash)

              const linkNode = (
                <Link
                  to={item.to}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  className={cn(
                    'flex items-center rounded-sm text-[14px] ei-transition ei-focus-ring',
                    collapsed
                      ? 'mx-auto h-10 w-10 justify-center'
                      : 'h-9 w-full gap-2.5 px-2.5',
                    active
                      ? 'bg-primary-subtle font-medium text-primary'
                      : 'font-normal text-muted-foreground hover:bg-surface-subtle hover:text-foreground',
                  )}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              )

              return (
                <li key={item.id}>
                  {collapsed ? (
                    <Tooltip>
                      <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                      <TooltipContent side="right">{item.label}</TooltipContent>
                    </Tooltip>
                  ) : (
                    linkNode
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export { SidebarNavigation }
