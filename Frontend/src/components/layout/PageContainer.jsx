import { useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'

// Routes migrated to the Phase 1+ light-mode design system render directly on bg-canvas.
const MIGRATED_ROUTES = new Set(['/dashboard', '/products', '/sales'])

/**
 * Consistent responsive main content container used across all authenticated routes.
 * Unmigrated legacy dark-styled pages stay wrapped in .ei-legacy-page-frame for
 * readability until their respective redesign phases.
 */
function PageContainer({ children, className }) {
  const { pathname } = useLocation()
  const isMigrated = MIGRATED_ROUTES.has(pathname)

  return (
    <main
      id="main-content"
      className={cn(
        'w-full min-w-0 flex-1 bg-canvas',
        'p-4 md:p-5 lg:px-8 lg:py-6',
        className,
      )}
    >
      {isMigrated ? (
        <div className="min-w-0 w-full">{children}</div>
      ) : (
        <div className="ei-legacy-page-frame min-w-0 w-full">{children}</div>
      )}
    </main>
  )
}

export { PageContainer }
