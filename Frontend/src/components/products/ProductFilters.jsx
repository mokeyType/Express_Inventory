import { Search, X } from 'lucide-react'
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { cn } from '@/lib/utils'
import { SORT_OPTIONS } from './stockStatus'

const ALL_CATEGORIES_VALUE = '__all__'

const VIEW_TABS = [
  { id: 'all', label: 'All products' },
  { id: 'low', label: 'Low stock' },
  { id: 'reserved', label: 'Fully reserved' },
  { id: 'out', label: 'Out of stock' },
]

/**
 * Compact inventory toolbar matching the backend's actual single-mode endpoints:
 * - Stock tabs: All (/all/paginated), Low stock (/minstock?min=5), Out of stock (/minstock?min=1)
 * - Search by name (/search)
 * - Category filter (/category)
 * - Ascending server-side sorting (sortBy)
 */
function ProductFilters({
  stockView,
  searchInput,
  category,
  categories,
  sortBy,
  hasActiveFilters,
  onStockViewChange,
  onSearchChange,
  onClearSearch,
  onCategoryChange,
  onSortChange,
  onReset,
}) {
  const isSearchActive = Boolean(searchInput.trim())
  const isCategoryActive = Boolean(category)

  return (
    <div className="flex flex-col gap-3">
      {/* Row 1: Stock view tabs + Clear filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Stock filter"
          className="inline-flex rounded-md border border-border bg-surface-subtle p-0.5"
        >
          {VIEW_TABS.map((tab) => {
            const selected = !isSearchActive && !isCategoryActive && stockView === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onStockViewChange(tab.id)}
                className={cn(
                  'h-8 rounded-sm px-3 text-[13px] font-medium whitespace-nowrap ei-transition ei-focus-ring',
                  selected
                    ? 'bg-surface text-foreground border border-border'
                    : 'border border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={onReset}>
            <X className="h-3.5 w-3.5" />
            <span>Clear filters</span>
          </Button>
        )}
      </div>

      {/* Row 2: Search input + Category + Sort */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 min-w-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="productSearch"
            type="search"
            value={searchInput}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search products by name..."
            aria-label="Search products by name"
            className="pl-9 pr-9"
          />
          {searchInput && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground ei-transition hover:bg-surface-subtle hover:text-foreground ei-focus-ring"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {categories.length > 0 && (
            <Select
              value={category || ALL_CATEGORIES_VALUE}
              onValueChange={(value) =>
                onCategoryChange(value === ALL_CATEGORIES_VALUE ? '' : value)
              }
            >
              <SelectTrigger aria-label="Filter by category" className="w-full sm:w-[172px]">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CATEGORIES_VALUE}>All categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={sortBy} onValueChange={onSortChange}>
            <SelectTrigger aria-label="Sort products" className="w-full sm:w-[172px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Honest helper note when a single-endpoint filter overrides stock tabs */}
      {(isSearchActive || isCategoryActive) && (
        <p className="text-[12px] text-muted-foreground">
          {isSearchActive
            ? `Searching all products matching "${searchInput.trim()}" (stock and category filters apply separately).`
            : `Showing all products in category "${category}" (stock and search filters apply separately).`}
        </p>
      )}
    </div>
  )
}

export default ProductFilters
