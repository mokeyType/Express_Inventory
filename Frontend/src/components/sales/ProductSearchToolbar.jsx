import { useEffect, useRef } from 'react'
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

const ALL_CATEGORIES = '__all__'

/**
 * Compact POS product search toolbar supporting server-side name search and category filter.
 * Pressing "/" outside inputs focuses the search box (never submits a sale).
 */
function ProductSearchToolbar({
  searchInput,
  category,
  categories,
  hasActiveFilters,
  onSearchChange,
  onClearSearch,
  onCategoryChange,
  onReset,
}) {
  const inputRef = useRef(null)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
      const tag = event.target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable) {
        return
      }
      event.preventDefault()
      inputRef.current?.focus()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="flex flex-col gap-2.5 border-b border-border p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            ref={inputRef}
            id="posProductSearch"
            type="search"
            value={searchInput}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search products by name..."
            aria-label="Search products by name"
            className="pl-9 pr-14"
          />
          {searchInput ? (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground ei-transition hover:bg-surface-subtle hover:text-foreground ei-focus-ring"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-[4px] border border-border bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-block"
            >
              /
            </kbd>
          )}
        </div>

        <div className="flex items-center gap-2">
          {categories.length > 0 && (
            <Select
              value={category || ALL_CATEGORIES}
              onValueChange={(value) => onCategoryChange(value === ALL_CATEGORIES ? '' : value)}
            >
              <SelectTrigger aria-label="Filter by category" className="w-full sm:w-[168px]">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={onReset} className="shrink-0">
              <X className="h-3.5 w-3.5" />
              <span>Clear</span>
            </Button>
          )}
        </div>
      </div>

      {searchInput.trim() && category && (
        <p className="text-[12px] text-muted-foreground">
          Searching all products by name.
        </p>
      )}
    </div>
  )
}

export default ProductSearchToolbar
