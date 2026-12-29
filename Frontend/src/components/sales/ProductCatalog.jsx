import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Loader2, PackageOpen, SearchX } from 'lucide-react'
import { Button, EmptyState, ErrorState, Skeleton } from '@/components/ui'
import ProductSearchToolbar from './ProductSearchToolbar'
import ProductCatalogItem from './ProductCatalogItem'

/**
 * Left-column POS product catalog backed by server-side pagination, search, and category filter.
 */
function ProductCatalog({
  products,
  page,
  totalPages,
  totalElements,
  pageSize,
  searchInput,
  category,
  categories,
  isFiltered,
  hasActiveFilters,
  showInitialSkeleton,
  isRefreshing,
  error,
  selectedQuantitiesById,
  disabled = false,
  onSearchChange,
  onClearSearch,
  onCategoryChange,
  onResetFilters,
  onRetry,
  onPageChange,
  onAddProduct,
}) {
  const startItem = totalElements === 0 ? 0 : page * pageSize + 1
  const endItem = totalElements === 0 ? 0 : Math.min(startItem + products.length - 1, totalElements)

  return (
    <section
      aria-label="Product catalog"
      className="flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-surface"
    >
      <div className="flex items-center justify-between gap-2 px-4 pt-4">
        <h2 className="ei-component-heading">Products</h2>
        {!showInitialSkeleton && !error && (
          <span className="text-[12px] text-muted-foreground tabular-nums">
            {totalElements.toLocaleString('en-IN')} available
          </span>
        )}
      </div>

      <ProductSearchToolbar
        searchInput={searchInput}
        category={category}
        categories={categories}
        hasActiveFilters={hasActiveFilters}
        onSearchChange={onSearchChange}
        onClearSearch={onClearSearch}
        onCategoryChange={onCategoryChange}
        onReset={onResetFilters}
      />

      {isRefreshing && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 border-b border-border bg-surface-subtle/60 px-4 py-1.5 text-[12px] text-muted-foreground"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>Updating products…</span>
        </div>
      )}

      {showInitialSkeleton ? (
        <div aria-busy="true" aria-label="Loading products">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5 last:border-b-0"
            >
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-3 w-28" />
                <Skeleton className="mt-1 h-3 w-32" />
              </div>
              <Skeleton className="h-8 w-8 rounded-sm" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="p-4">
          <ErrorState
            title="Unable to load products"
            description={error}
            onRetry={onRetry}
          />
        </div>
      ) : products.length === 0 ? (
        <div className="p-4">
          {isFiltered ? (
            <EmptyState
              icon={SearchX}
              title="No matching products"
              description="Try a different search or clear your filters."
              className="border-0 bg-transparent"
              action={
                <Button variant="outline" size="sm" onClick={onResetFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={PackageOpen}
              title="No products available"
              description="Add products to your inventory before creating a sale."
              className="border-0 bg-transparent"
              action={
                <Button asChild size="sm">
                  <Link to="/products">Go to Products</Link>
                </Button>
              }
            />
          )}
        </div>
      ) : (
        <div className={isRefreshing ? 'opacity-70 ei-transition' : undefined}>
          {products.map((product) => (
            <ProductCatalogItem
              key={product.productId}
              product={product}
              selectedQuantity={selectedQuantitiesById[product.productId] || 0}
              onAdd={onAddProduct}
              disabled={disabled}
            />
          ))}
        </div>
      )}

      {/* Compact pagination footer */}
      {!showInitialSkeleton && !error && totalElements > 0 && (
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
          <span className="text-[12px] text-muted-foreground tabular-nums">
            {startItem}–{endItem} of {totalElements.toLocaleString('en-IN')}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-muted-foreground tabular-nums">
              Page {page + 1} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                disabled={isRefreshing || page <= 0}
                onClick={() => onPageChange(page - 1)}
                aria-label="Previous product page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={isRefreshing || page >= totalPages - 1}
                onClick={() => onPageChange(page + 1)}
                aria-label="Next product page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default ProductCatalog
