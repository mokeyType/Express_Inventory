import { Link } from 'react-router-dom'
import { ArrowLeft, Store } from 'lucide-react'
import { AuthBrandPanel } from './AuthBrandPanel'

/**
 * Shared split-screen layout for Login and Registration pages (outside AppLayout).
 * Desktop: ~45% authentication form / ~55% product branding panel.
 * Mobile: clean single-column layout with natural vertical scrolling.
 */
function AuthLayout({ children }) {
  const year = new Date().getFullYear()

  return (
    <div className="grid min-h-screen w-full grid-cols-1 overflow-x-clip bg-surface text-foreground lg:grid-cols-[minmax(0,45%)_minmax(0,55%)]">
      {/* Left column: form */}
      <div className="flex min-h-screen flex-col px-5 py-6 sm:px-8 lg:px-12 lg:py-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-sm ei-focus-ring"
            aria-label="ExpressInventory home"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Store className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">
              ExpressInventory
            </span>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-sm text-[13px] font-medium text-muted-foreground ei-transition hover:text-foreground ei-focus-ring"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>

        <main className="mx-auto flex w-full max-w-[390px] flex-1 flex-col justify-center py-10">
          {children}
        </main>

        <footer className="text-[12px] text-muted-foreground">
          © {year} ExpressInventory
        </footer>
      </div>

      {/* Right column: restrained brand & product showcase */}
      <AuthBrandPanel />
    </div>
  )
}

export { AuthLayout }
