import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AppHeader } from './AppHeader'
import { AppSidebar } from './AppSidebar'
import { MobileSidebar } from './MobileSidebar'
import { PageContainer } from './PageContainer'

const SIDEBAR_STORAGE_KEY = 'ei-sidebar-collapsed'

function getInitialCollapsed() {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

/**
 * Persistent authenticated workspace shell combining desktop sidebar,
 * mobile navigation drawer, compact header, and main page container.
 */
function AppLayout() {
  const { pathname, hash } = useLocation()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(getInitialCollapsed)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((current) => {
      const next = !current
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
      } catch {
        // Ignore storage errors (private mode / blocked storage)
      }
      return next
    })
  }, [])

  // Handle in-page anchor navigation (e.g., Sales history -> /dashboard#sales-history)
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' })
      return undefined
    }

    const targetId = hash.slice(1)
    const timer = window.setTimeout(() => {
      const target = document.getElementById(targetId)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }, 60)

    return () => window.clearTimeout(timer)
  }, [pathname, hash])

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-canvas text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-sm focus:bg-primary focus:px-3 focus:py-2 focus:text-[13px] focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <AppSidebar collapsed={sidebarCollapsed} />
      <MobileSidebar open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={toggleSidebar}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <PageContainer>
          <Outlet />
        </PageContainer>
      </div>
    </div>
  )
}

export { AppLayout }
