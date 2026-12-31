import { Clock, CreditCard, Info, LayoutDashboard, Package, Receipt, Settings } from 'lucide-react'

/**
 * Single source of truth for authenticated workspace navigation and breadcrumbs.
 */
export const navGroups = [
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      {
        id: 'overview',
        label: 'Overview',
        to: '/dashboard',
        icon: LayoutDashboard,
        isActive: (pathname, hash) => pathname === '/dashboard' && hash !== '#sales-history',
      },
      {
        id: 'products',
        label: 'Products',
        to: '/products',
        icon: Package,
        isActive: (pathname) => pathname === '/products',
      },
      {
        id: 'pending-sales',
        label: 'Pending sales',
        to: '/pending-sales',
        icon: Clock,
        isActive: (pathname) => pathname === '/pending-sales',
      },
      {
        id: 'payments',
        label: 'Payments',
        to: '/payments',
        icon: CreditCard,
        isActive: (pathname) => pathname === '/payments',
      },
      {
        id: 'sales-history',
        label: 'Sales history',
        to: '/dashboard#sales-history',
        icon: Receipt,
        isActive: (pathname, hash) => pathname === '/dashboard' && hash === '#sales-history',
      },
    ],
  },
  {
    id: 'preferences',
    label: 'Preferences',
    items: [
      {
        id: 'settings',
        label: 'Settings',
        to: '/settings',
        icon: Settings,
        isActive: (pathname) => pathname === '/settings',
      },
      {
        id: 'about',
        label: 'About',
        to: '/about',
        icon: Info,
        isActive: (pathname) => pathname === '/about',
      },
    ],
  },
]

export function getBreadcrumbs(pathname, hash) {
  if (pathname === '/sales') {
    return [
      { label: 'Workspace', to: '/dashboard' },
      { label: 'New sale' },
    ]
  }
  if (/^\/sales\/\d+\/payment$/.test(pathname)) {
    return [
      { label: 'Pending sales', to: '/pending-sales' },
      { label: 'Payment' },
    ]
  }

  for (const group of navGroups) {
    const match = group.items.find((item) => item.isActive(pathname, hash))
    if (match) {
      return [
        { label: group.label, to: group.id === 'workspace' ? '/dashboard' : undefined },
        { label: match.label },
      ]
    }
  }

  return [
    { label: 'Workspace', to: '/dashboard' },
    { label: 'Overview' },
  ]
}
