import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'

const SAMPLE_PRODUCTS = [
  { id: 'p1', name: 'Basmati Rice', category: 'Grains', available: 48, reserved: 4 },
  { id: 'p2', name: 'Cooking Oil', category: 'Essentials', available: 32, reserved: 2 },
  { id: 'p3', name: 'Wheat Flour', category: 'Grains', available: 8, reserved: 0, low: true },
  { id: 'p4', name: 'Refined Sugar', category: 'Essentials', available: 26, reserved: 3 },
  { id: 'p5', name: 'Toor Dal', category: 'Pulses', available: 4, reserved: 1, low: true },
]

const CATEGORIES = ['All', 'Grains', 'Essentials', 'Pulses']

/**
 * Isolated mock inventory table with local search & category filtering.
 * Zero API calls or production data dependencies.
 */
function InventoryPreview() {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return SAMPLE_PRODUCTS.filter((item) => {
      const matchesCat = activeCategory === 'All' || item.category === activeCategory
      const matchesQuery = !q || item.name.toLowerCase().includes(q)
      return matchesCat && matchesQuery
    })
  }, [query, activeCategory])

  return (
    <div
      data-no-swipe
      className="flex h-full flex-col rounded-md border border-border bg-surface p-4 text-foreground"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold text-foreground">Inventory</p>
          <p className="text-[11px] text-muted-foreground">Sample preview data</p>
        </div>
        <span className="rounded-sm bg-primary-subtle px-2 py-0.5 text-[11px] font-medium text-primary tabular-nums">
          {filtered.length} items
        </span>
      </div>

      {/* Local search */}
      <div className="relative mb-2.5">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search sample products..."
          aria-label="Search sample products"
          className="h-8 w-full rounded-sm border border-border bg-canvas pl-8 pr-2.5 text-[12px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      {/* Category pills */}
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Sample categories">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setActiveCategory(category)}
            className={cn(
              'rounded-sm border px-2 py-1 text-[11px] font-medium transition-colors',
              activeCategory === category
                ? 'border-primary bg-primary-subtle text-primary'
                : 'border-border bg-canvas text-muted-foreground hover:text-foreground',
            )}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Compact table */}
      <div className="flex-1 overflow-x-auto rounded-sm border border-border">
        <table className="w-full min-w-[260px] text-left text-[12px]">
          <thead className="bg-surface-subtle text-[11px] font-medium text-muted-foreground">
            <tr>
              <th className="px-2.5 py-2">Product</th>
              <th className="px-2.5 py-2 text-right">Available</th>
              <th className="px-2.5 py-2 text-right">Reserved</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-[12px] text-muted-foreground">
                  No matching sample products.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-surface-subtle/50">
                  <td className="px-2.5 py-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full',
                          item.low ? 'bg-warning' : 'bg-success',
                        )}
                        aria-hidden="true"
                      />
                      <span className="font-medium text-foreground">{item.name}</span>
                    </div>
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums">
                    <span className={cn(item.low ? 'font-semibold text-warning' : 'text-foreground')}>
                      {item.available}
                    </span>
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums text-muted-foreground">
                    {item.reserved}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export { InventoryPreview }
