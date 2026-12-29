import { cn } from '@/lib/utils'

/**
 * Consistent responsive main content container used across all authenticated routes.
 * Every authenticated page now uses Phase 1 semantic tokens directly on bg-canvas.
 */
function PageContainer({ children, className }) {
  return (
    <main
      id="main-content"
      className={cn(
        'w-full min-w-0 flex-1 bg-canvas',
        'p-4 md:p-5 lg:px-8 lg:py-6',
        className,
      )}
    >
      <div className="min-w-0 w-full">{children}</div>
    </main>
  )
}

export { PageContainer }
