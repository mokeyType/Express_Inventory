import { cn } from '@/lib/utils'

/**
 * Consistent responsive main content container used across all authenticated routes.
 * Includes a temporary scoped surface wrapper so unmigrated dark-styled pages remain
 * legible against the new light-mode shell until each page is redesigned in later phases.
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
      <div className="ei-legacy-page-frame min-w-0 w-full">{children}</div>
    </main>
  )
}

export { PageContainer }
