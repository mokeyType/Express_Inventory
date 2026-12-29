import { Link } from 'react-router-dom'
import { Store } from 'lucide-react'
import { Reveal } from './motion'

/**
 * Minimal public footer listing only working routes and the project repository.
 */
function PublicFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="bg-surface">
      <Reveal
        direction="none"
        duration={450}
        className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="flex max-w-xs flex-col gap-2">
            <Link
              to="/"
              className="flex w-fit items-center gap-2 rounded-sm ei-focus-ring"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Store className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="text-[14px] font-semibold text-foreground">
                ExpressInventory
              </span>
            </Link>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Inventory and sales management for shopkeepers and small businesses.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px]">
            <a
              href="#features"
              className="text-muted-foreground ei-transition hover:text-foreground ei-focus-ring rounded-sm"
            >
              Features
            </a>
            <a
              href="#about"
              className="text-muted-foreground ei-transition hover:text-foreground ei-focus-ring rounded-sm"
            >
              About
            </a>
            <Link
              to="/login"
              className="text-muted-foreground ei-transition hover:text-foreground ei-focus-ring rounded-sm"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="text-muted-foreground ei-transition hover:text-foreground ei-focus-ring rounded-sm"
            >
              Get started
            </Link>
            <a
              href="https://github.com/mokeyType/Express_Inventory"
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground ei-transition hover:text-foreground ei-focus-ring rounded-sm"
            >
              GitHub
            </a>
          </nav>
        </div>

        <div className="border-t border-border pt-6 text-[12px] text-muted-foreground">
          © {year} ExpressInventory. All rights reserved.
        </div>
      </Reveal>
    </footer>
  )
}

export { PublicFooter }
