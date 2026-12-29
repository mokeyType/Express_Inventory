import { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { getBreadcrumbs } from './navConfig'

/**
 * Route-aware breadcrumbs derived strictly from existing application routes.
 */
function Breadcrumbs() {
  const { pathname, hash } = useLocation()
  const crumbs = getBreadcrumbs(pathname, hash)

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-[14px] leading-none">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1

          return (
            <Fragment key={`${crumb.label}-${index}`}>
              {index > 0 && (
                <li aria-hidden="true" className="shrink-0 text-subtle-foreground">
                  <ChevronRight className="h-3.5 w-3.5" />
                </li>
              )}
              <li className={isLast ? 'min-w-0 truncate' : 'hidden shrink-0 sm:block'}>
                {isLast ? (
                  <span aria-current="page" className="font-medium text-foreground">
                    {crumb.label}
                  </span>
                ) : crumb.to ? (
                  <Link
                    to={crumb.to}
                    className="text-muted-foreground ei-transition hover:text-foreground ei-focus-ring rounded-sm"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">{crumb.label}</span>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}

export { Breadcrumbs }
