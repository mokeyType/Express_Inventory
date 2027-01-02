import { Link } from 'react-router-dom'
import { Store } from 'lucide-react'

/**
 * Deep Navy (#0B1523) footer with white branding, muted light-blue links, and mint hover accents.
 */
function PublicFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="bg-[#0b1523] text-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
          <div className="flex max-w-xs flex-col gap-2.5 lg:col-span-5">
            <Link
              to="/"
              className="flex w-fit items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ffcbe]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0ffcbe] text-[#0b1523]">
                <Store className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span className="text-[14px] font-semibold text-white">
                ExpressInventory
              </span>
            </Link>
            <p className="text-[13px] leading-relaxed text-[#9eb5cc]">
              Inventory, sales and manual Cash/UPI payment management built for shopkeepers and
              small businesses.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div className="flex flex-col gap-2.5">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-white">
                Product
              </h3>
              <ul className="flex flex-col gap-2 text-[13px]">
                <li>
                  <a href="#features" className="rounded-sm text-[#9eb5cc] ei-transition hover:text-[#0ffcbe]">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#about" className="rounded-sm text-[#9eb5cc] ei-transition hover:text-[#0ffcbe]">
                    About
                  </a>
                </li>
                <li>
                  <a href="#faq" className="rounded-sm text-[#9eb5cc] ei-transition hover:text-[#0ffcbe]">
                    FAQ
                  </a>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-white">
                Account
              </h3>
              <ul className="flex flex-col gap-2 text-[13px]">
                <li>
                  <Link to="/login" className="rounded-sm text-[#9eb5cc] ei-transition hover:text-[#0ffcbe]">
                    Log in
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="rounded-sm text-[#9eb5cc] ei-transition hover:text-[#0ffcbe]">
                    Get started
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-white">
                Resources
              </h3>
              <ul className="flex flex-col gap-2 text-[13px]">
                <li>
                  <a
                    href="https://github.com/mokeyType/Express_Inventory"
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-sm text-[#9eb5cc] ei-transition hover:text-[#0ffcbe]"
                  >
                    GitHub
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-[12px] text-[#8ea6c0]">
          © {year} ExpressInventory. All rights reserved.
        </div>
      </div>
    </footer>
  )
}

export { PublicFooter }
