import { useState } from 'react'
import { Link } from 'react-router-dom'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Menu, Store, X } from 'lucide-react'
import { useAuth } from '@/context/useAuth'
import { Button } from '@/components/ui'

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'About', href: '#about' },
]

/**
 * Compact public marketing navbar (64px) completely separate from the authenticated AppShell.
 */
function PublicNavbar() {
  const { isAuthenticated } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  const closeMobile = () => setMobileOpen(false)

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 rounded-sm ei-focus-ring"
          aria-label="ExpressInventory home"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Store className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">
            ExpressInventory
          </span>
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Public navigation" className="hidden items-center gap-6 md:flex">
          <div className="flex items-center gap-5">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-sm text-[14px] font-medium text-muted-foreground ei-transition hover:text-foreground ei-focus-ring"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Button asChild size="sm">
                <Link to="/dashboard">Open dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </nav>

        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </div>

      {/* Accessible mobile menu drawer */}
      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-overlay md:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-x-0 top-0 z-50 border-b border-border bg-surface p-4 shadow-dialog focus:outline-none md:hidden"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <DialogPrimitive.Title className="flex items-center gap-2.5 text-[15px] font-semibold text-foreground">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <Store className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
                </span>
                <span>ExpressInventory</span>
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                aria-label="Close menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-muted-foreground ei-transition hover:bg-surface-subtle hover:text-foreground ei-focus-ring"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            <nav aria-label="Mobile navigation" className="mt-3 flex flex-col gap-1">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={closeMobile}
                  className="flex h-11 items-center rounded-sm px-2 text-[15px] font-medium text-foreground ei-transition hover:bg-surface-subtle ei-focus-ring"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
              {isAuthenticated ? (
                <Button asChild size="lg" className="w-full">
                  <Link to="/dashboard" onClick={closeMobile}>
                    Open dashboard
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="lg" className="w-full">
                    <Link to="/register" onClick={closeMobile}>
                      Get started
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="w-full">
                    <Link to="/login" onClick={closeMobile}>
                      Log in
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </header>
  )
}

export { PublicNavbar }
