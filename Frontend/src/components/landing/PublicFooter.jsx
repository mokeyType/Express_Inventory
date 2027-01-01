import { Link } from 'react-router-dom'
import { Store } from 'lucide-react'

/**
 * Organized public footer listing only working anchors and real links.
 */
function PublicFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
          <div className="flex max-w-xs flex-col gap-2.5 lg:col-span-5">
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
              Inventory, sales and manual Cash/UPI payment management built for shopkeepers and
              small businesses.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div className="flex flex-col gap-2.5">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-foreground">
                Product
              </h3>
              <ul className="flex flex-col gap-2 text-[13px]">
                <li>
                  <a href="#features" className="rounded-sm text-muted-foreground ei-transition hover:text-foreground ei-focus-ring">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#workflow" className="rounded-sm text-muted-foreground ei-transition hover:text-foreground ei-focus-ring">
                    How it works
                  </a>
                </li>
                <li>
                  <a href="#about" className="rounded-sm text-muted-foreground ei-transition hover:text-foreground ei-focus-ring">
                    About
                  </a>
                </li>
                <li>
                  <a href="#faq" className="rounded-sm text-muted-foreground ei-transition hover:text-foreground ei-focus-ring">
                    FAQ
                  </a>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-foreground">
                Account
              </h3>
              <ul className="flex flex-col gap-2 text-[13px]">
                <li>
                  <Link to="/login" className="rounded-sm text-muted-foreground ei-transition hover:text-foreground ei-focus-ring">
                    Log in
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="rounded-sm text-muted-foreground ei-transition hover:text-foreground ei-focus-ring">
                    Get started
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-foreground">
                Resources
              </h3>
              <ul className="flex flex-col gap-2 text-[13px]">
                <li>
                  <a
                    href="https://github.com/mokeyType/Express_Inventory"
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-sm text-muted-foreground ei-transition hover:text-foreground ei-focus-ring"
                  >
                    GitHub
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 text-[12px] text-muted-foreground">
          © {year} ExpressInventory. All rights reserved.
        </div>
      </div>
    </footer>
  )
}

export { PublicFooter }
