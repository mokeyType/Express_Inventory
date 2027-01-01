import { Suspense, useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ErrorBoundary, Skeleton } from '@/components/ui'
import { PendingSalesProvider } from '@/context/PendingSalesContext'
import { DemoProvider } from '@/context/DemoContext'
import { AppHeader } from './AppHeader'
import { AppSidebar } from './AppSidebar'
import { MobileSidebar } from './MobileSidebar'
import { OfflineBanner } from './OfflineBanner'
import { PageContainer } from './PageContainer'

const SIDEBAR_STORAGE_KEY = 'ei-sidebar-collapsed'

function getInitialCollapsed() {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function RouteContentFallback() {
  return (
    <div aria-busy="true" aria-label="Loading page" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Skeleton className="h-24 w-full rounded-md" />
        <Skeleton className="h-24 w-full rounded-md" />
        <Skeleton className="h-24 w-full rounded-md" />
      </div>
      <Skeleton className="h-72 w-full rounded-md" />
    </div>
  )
}

/**
 * Persistent authenticated workspace shell combining desktop sidebar,
 * mobile navigation drawer, compact header, offline banner, error boundary,
 * and route-level suspense fallback inside PageContainer.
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
    <PendingSalesProvider>
      <DemoProvider>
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
          <OfflineBanner />
          <PageContainer>
            <ErrorBoundary key={pathname}>
              <Suspense fallback={<RouteContentFallback />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </PageContainer>
        </div>
      </div>
      </DemoProvider>
    </PendingSalesProvider>
  )
}

export { AppLayout }
