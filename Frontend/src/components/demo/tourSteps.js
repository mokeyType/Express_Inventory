/**
 * Centralized step definitions for the ExpressInventory guided product tour.
 * All selectors use stable data-tour attributes (never fragile CSS classes).
 */
export const DEMO_DURATION_LABEL = 'About 2 minutes'

export const TOUR_STEPS = [
  // Phase 1: Dashboard
  {
    id: 'dashboard-overview',
    phase: '1 · Dashboard',
    route: '/dashboard',
    selector: '[data-tour="dashboard-overview"]',
    title: 'Your business at a glance',
    description:
      '<p>This overview summarizes your store performance for the selected date range.</p>' +
      '<ul class="ei-tour-bullets">' +
      '<li><strong>Total revenue</strong> &amp; <strong>total sales</strong> from completed transactions</li>' +
      '<li><strong>Average sale value</strong> to track order size</li>' +
      '<li><strong>Low stock items</strong> showing products running low right now</li>' +
      '</ul>',
    side: 'bottom',
    align: 'start',
  },
  {
    id: 'sidebar-nav',
    phase: '1 · Dashboard',
    route: '/dashboard',
    selector: '[data-tour="sidebar-nav"]',
    fallbackSelector: '[data-tour="mobile-menu-btn"]',
    title: 'Navigate your workspace',
    description:
      '<p>Use the sidebar to jump straight to <strong>Products</strong>, <strong>Pending sales</strong>, <strong>Payments</strong>, <strong>Sales history</strong>, and <strong>Settings</strong>.</p>' +
      '<p class="ei-tour-note">The green <strong>+ New sale</strong> button is always one click away when a customer is ready to check out.</p>',
    side: 'right',
    align: 'start',
  },
  {
    id: 'dashboard-analytics',
    phase: '1 · Dashboard',
    route: '/dashboard',
    selector: '[data-tour="dashboard-analytics"]',
    title: 'Revenue, sales volume & stock alerts',
    description:
      '<p>Track daily revenue and number of sales side by side with your current low-stock alerts so you can restock before running out.</p>',
    side: 'top',
    align: 'center',
  },

  // Phase 2: Product Management
  {
    id: 'add-product',
    phase: '2 · Products',
    route: '/products',
    selector: '[data-tour="add-product"]',
    title: 'Add new products quickly',
    description:
      '<p>Click <strong>Add product</strong> to enter a product name, category, brand, selling price, and starting stock quantity.</p>' +
      '<p class="ei-tour-note">No forms are opened or submitted during this tour, so your real inventory stays untouched.</p>',
    side: 'bottom',
    align: 'end',
  },
  {
    id: 'products-toolbar',
    phase: '2 · Products',
    route: '/products',
    selector: '[data-tour="products-toolbar"]',
    title: 'Search, filter & sort inventory',
    description:
      '<ul class="ei-tour-bullets">' +
      '<li>Switch between <strong>All</strong>, <strong>Low stock</strong>, <strong>Out of stock</strong>, and <strong>Fully reserved</strong></li>' +
      '<li>Search by product name or filter by category</li>' +
      '<li>Sort by price, stock, or name across paginated results</li>' +
      '</ul>',
    side: 'bottom',
    align: 'start',
  },
  {
    id: 'products-table',
    phase: '2 · Products',
    route: '/products',
    selector: '[data-tour="products-table"]',
    title: 'Manage stock, prices & edits',
    description:
      '<p>Review every product’s selling price, <strong>available stock</strong>, <strong>reserved stock</strong>, and status badge in one table. Edit details, restock, or inspect active reservations from each row.</p>',
    side: 'top',
    align: 'center',
  },

  // Phase 3: Sales Management
  {
    id: 'sales-catalog',
    phase: '3 · New Sale',
    route: '/sales',
    selector: '[data-tour="sales-catalog"]',
    preview: 'sales',
    title: 'Pick products for a sale',
    description:
      '<p>Search your catalog, check available quantities in real time, and add products to the current sale with one click.</p>' +
      '<p class="ei-tour-note">Out-of-stock items cannot be added, so you never promise units you do not have.</p>',
    side: 'right',
    align: 'start',
  },
  {
    id: 'current-sale-panel',
    phase: '3 · New Sale',
    route: '/sales',
    selector: '[data-tour="current-sale-panel"]',
    fallbackSelector: '[data-tour="mobile-cart-bar"]',
    title: 'Review cart & choose payment method',
    description:
      '<p>Adjust quantities, remove items, review the live total, and pick <strong>Cash</strong> or <strong>UPI</strong> before proceeding to checkout.</p>' +
      '<p class="ei-tour-note">No real sale is created during this guided tour.</p>',
    side: 'left',
    align: 'start',
  },

  // Phase 4: Stock Reservation & Checkout
  {
    id: 'pending-sales-overview',
    phase: '4 · Stock Reservation',
    route: '/pending-sales',
    selector: '[data-tour="pending-sales-overview"]',
    preview: 'reservation',
    title: 'Stock stays protected during checkout',
    description:
      '<ul class="ei-tour-bullets">' +
      '<li>When checkout begins, items move from <strong>Available stock</strong> to <strong>Reserved stock</strong></li>' +
      '<li>Another simultaneous sale cannot sell those same reserved units</li>' +
      '<li>Confirming payment completes the sale; cancelling releases the reserved stock back to available</li>' +
      '</ul>' +
      '<p class="ei-tour-note">Check the <strong>Demo Preview</strong> panel for a sample breakdown — no stock is reserved here.</p>',
    side: 'bottom',
    align: 'start',
  },

  // Phase 5: Payment Management
  {
    id: 'payments-overview',
    phase: '5 · Payments',
    route: '/payments',
    selector: '[data-tour="payments-overview"]',
    preview: 'payment',
    title: 'Cash & direct UPI payments',
    description:
      '<ul class="ei-tour-bullets">' +
      '<li><strong>Cash</strong>: confirm once you receive payment at the counter</li>' +
      '<li><strong>UPI</strong>: ExpressInventory generates an amount-specific QR code paid directly to your UPI account</li>' +
      '<li>Always verify payment in your bank or UPI app before confirming manually</li>' +
      '<li>Cancelled checkouts leave no payment record and can be safely recovered</li>' +
      '</ul>' +
      '<p class="ei-tour-note">All confirmed payments appear here for easy reconciliation.</p>',
    side: 'bottom',
    align: 'start',
  },

  // Phase 6: Sales History
  {
    id: 'sales-history',
    phase: '6 · Sales History',
    route: '/dashboard',
    hash: '#sales-history',
    selector: '[data-tour="sales-history"]',
    title: 'Look up any past transaction',
    description:
      '<p>Review completed sales, search by <strong>Sale ID</strong>, filter by a specific date or product, and open any row to inspect purchased items, quantities, amounts, and payment details.</p>',
    side: 'top',
    align: 'center',
  },

  // Phase 7: Settings
  {
    id: 'settings-payment',
    phase: '7 · Settings',
    route: '/settings',
    selector: '[data-tour="settings-payment"]',
    title: 'Configure your UPI details',
    description:
      '<p>Enter your own UPI ID and business payee name so checkout QR codes send customer payments directly to your account. Cash payments are always enabled.</p>',
    side: 'top',
    align: 'center',
  },
  {
    id: 'settings-security',
    phase: '7 · Settings',
    route: '/settings',
    selector: '[data-tour="settings-security"]',
    title: 'Manage account security & passwords',
    description:
      '<p>Review your sign-in method, create a password if you signed up with Google, or update your password with email OTP verification.</p>' +
      '<p class="ei-tour-note">No OTP emails are sent and no settings are changed during the demo.</p>',
    side: 'top',
    align: 'center',
  },

  // Phase 8: Demo & Tutorials (Final Step)
  {
    id: 'demo-settings',
    phase: '8 · Finished',
    route: '/settings',
    hash: '#demo-settings',
    selector: '[data-tour="demo-settings-toggle"]',
    title: "You're ready to get started!",
    description:
      '<p>You can control whether this demo invitation appears whenever you log in.</p>' +
      '<p class="ei-tour-note">Turn off <strong>Show demo on login</strong> if you no longer need the invitation. You can always return to this section and manually start the demo again.</p>',
    side: 'top',
    align: 'center',
    isFinal: true,
  },
]
