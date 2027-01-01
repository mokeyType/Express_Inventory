import { BarChart3, Compass, CreditCard, Package, ShieldCheck, ShoppingCart } from 'lucide-react'

/**
 * Single source of truth for the ExpressInventory landing page interactive feature carousel.
 * All preview components use strictly isolated frontend mock data (zero backend requests).
 */
export const FEATURE_SLIDES = [
  {
    id: 'inventory',
    tabLabel: 'Inventory',
    icon: Package,
    eyebrow: 'SMART STOCK MANAGEMENT',
    title: 'Complete control over your inventory.',
    description:
      'Organize your products, monitor stock availability and manage your inventory from one centralized workspace.',
    capabilities: [
      'Product creation and management',
      'Category-based organization',
      'Product search and filtering',
      'Available and reserved stock',
      'Low-stock identification',
    ],
  },
  {
    id: 'sales',
    tabLabel: 'Sales',
    icon: ShoppingCart,
    eyebrow: 'SIMPLIFIED SALES',
    title: 'From cart to checkout, effortlessly.',
    description:
      'Create sales, manage multiple products and complete transactions through a streamlined sales workspace.',
    capabilities: [
      'Multi-product sales',
      'Quantity management',
      'Automatic total calculation',
      'Stock availability validation',
      'Stock reservation during checkout',
    ],
  },
  {
    id: 'payments',
    tabLabel: 'Payments',
    icon: CreditCard,
    eyebrow: 'FLEXIBLE PAYMENTS',
    title: 'Make every payment simpler.',
    description:
      'Complete everyday transactions using cash or dynamic UPI QR payments through a unified checkout experience.',
    capabilities: [
      'Cash payment workflow',
      'Dynamic UPI QR generation',
      'Payment status management',
      'Checkout and stock reservation workflow',
      'Payment settings',
    ],
  },
  {
    id: 'analytics',
    tabLabel: 'Analytics',
    icon: BarChart3,
    eyebrow: 'BUSINESS INSIGHTS',
    title: 'Understand how your business performs.',
    description:
      "Monitor sales revenue, review business activity and understand your store's performance through clear visual insights.",
    capabilities: [
      'Revenue overview',
      'Sales history',
      'Product performance',
      'Sales activity',
      'Business statistics',
    ],
  },
  {
    id: 'security',
    tabLabel: 'Security',
    icon: ShieldCheck,
    eyebrow: 'BUILT WITH SECURITY IN MIND',
    title: 'Your business data stays yours.',
    description:
      "Manage your business with secure authentication and independent access to your store's information.",
    capabilities: [
      'Google authentication',
      'Email and password authentication',
      'OTP-based password creation',
      'Secure password management',
      'Business data isolation',
    ],
  },
  {
    id: 'guided-tour',
    tabLabel: 'Guided Tour',
    icon: Compass,
    eyebrow: 'EASY ONBOARDING',
    title: 'Get started with confidence.',
    description:
      'Explore ExpressInventory through a guided walkthrough that helps you understand the application before managing your own store.',
    capabilities: [
      'Interactive application walkthrough',
      'Feature explanations',
      'Guided navigation',
      'Configurable demo preferences',
      'Ability to revisit tutorials',
    ],
  },
]
