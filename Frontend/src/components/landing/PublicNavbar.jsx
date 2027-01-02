import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Menu, Store, X } from 'lucide-react'
import { useAuth } from '@/context/useAuth'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

const navLinks = [
  { label: 'Features', href: '#features', sectionId: 'features' },
  { label: 'About', href: '#about', sectionId: 'about' },
  { label: 'FAQ', href: '#faq', sectionId: 'faq' },
]

/**
 * Compact public marketing navbar (64px) completely separate from the authenticated AppShell.
 */
function PublicNavbar() {
  const { isAuthenticated } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState('')

  const closeMobile = () => setMobileOpen(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined

    const sections = navLinks
      .map((item) => document.getElementById(item.sectionId))
      .filter(Boolean)

    if (sections.length === 0) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)

        if (visible.length > 0) {
          setActiveSection(visible[0].target.id)
        } else if (window.scrollY < 160) {
          setActiveSection('')
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: [0.1, 0.35, 0.6] },
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b text-white ei-transition',
        scrolled
          ? 'border-white/15 bg-[#09599e]/95 shadow-[0_2px_10px_rgba(11,21,35,0.2)] backdrop-blur-md'
          : 'border-white/15 bg-[#106ebe]',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ffcbe]"
          aria-label="ExpressInventory home"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#0ffcbe] text-[#0b1523]">
            <Store className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-white">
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
                data-active={activeSection === item.sectionId ? 'true' : 'false'}
                className={cn(
                  'ei-nav-link rounded-sm text-[14px] font-medium ei-transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ffcbe]',
                  activeSection === item.sectionId ? 'text-white' : 'text-white/80',
                )}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Button
                asChild
                size="sm"
                className="bg-[#0ffcbe] font-semibold text-[#0b1523] hover:bg-[#0be3aa]"
              >
                <Link to="/dashboard">Open dashboard</Link>
              </Button>
            ) : (
              <>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/12 hover:text-white"
                >
                  <Link to="/login">Log in</Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  className="bg-[#0ffcbe] font-semibold text-[#0b1523] hover:bg-[#0be3aa]"
                >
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
          className="text-white hover:bg-white/12 hover:text-white md:hidden"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </div>

      {/* Accessible mobile menu drawer */}
      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="ei-mobile-overlay fixed inset-0 z-50 bg-overlay md:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="ei-mobile-sheet fixed inset-x-0 top-0 z-[55] border-b border-white/15 bg-[#09599e] p-4 text-white shadow-dialog focus:outline-none md:hidden"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <DialogPrimitive.Title className="flex items-center gap-2.5 text-[15px] font-semibold text-white">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#0ffcbe] text-[#0b1523]">
                  <Store className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
                </span>
                <span>ExpressInventory</span>
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                aria-label="Close menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-white/80 ei-transition hover:bg-white/12 hover:text-white"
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
                  className="flex h-11 items-center rounded-sm px-2 text-[15px] font-medium text-white ei-transition hover:bg-white/10"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="mt-4 flex flex-col gap-2 border-t border-white/15 pt-4">
              {isAuthenticated ? (
                <Button
                  asChild
                  size="lg"
                  className="w-full bg-[#0ffcbe] font-semibold text-[#0b1523] hover:bg-[#0be3aa]"
                >
                  <Link to="/dashboard" onClick={closeMobile}>
                    Open dashboard
                  </Link>
                </Button>
              ) : (
                <>
                  <Button
                    asChild
                    size="lg"
                    className="w-full bg-[#0ffcbe] font-semibold text-[#0b1523] hover:bg-[#0be3aa]"
                  >
                    <Link to="/register" onClick={closeMobile}>
                      Get started
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="w-full border-white/35 bg-transparent text-white hover:bg-white/12 hover:text-white"
                  >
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
