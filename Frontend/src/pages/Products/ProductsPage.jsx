import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, PackageOpen, Plus, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { Button, EmptyState, ErrorState } from '@/components/ui'
import InventorySummary from '@/components/products/InventorySummary'
import ProductFilters from '@/components/products/ProductFilters'
import ProductTable from '@/components/products/ProductTable'
import ProductCard from '@/components/products/ProductCard'
import ProductsTableSkeleton from '@/components/products/ProductsTableSkeleton'
import ProductForm from '@/components/products/ProductForm'
import ProductReservationsDrawer from '@/components/products/ProductReservationsDrawer'
import DeleteModal from '@/components/products/DeleteModal'
import Pagination from '@/components/products/Pagination'
import {
  LOW_STOCK_THRESHOLD,
  isAbortError,
  productService,
} from '@/services/productService'
import { useDelayedFlag } from '@/lib/useDelayedFlag'

const DEFAULT_PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 350

function ProductsPage() {
  // Server-side query state
  const [stockView, setStockView] = useState('all') // 'all' | 'low' | 'out'
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('')
  const [sortBy, setSortBy] = useState('productId')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [refreshKey, setRefreshKey] = useState(0)

  // Loaded product page & summary counts
  const [pageData, setPageData] = useState({
    content: [],
    totalElements: 0,
    totalPages: 1,
    number: 0,
    size: DEFAULT_PAGE_SIZE,
  })
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false)
  const [isLoadingList, setIsLoadingList] = useState(true)
  const [listError, setListError] = useState('')

  const [summary, setSummary] = useState({
    total: null,
    lowStock: null,
    outOfStock: null,
    fullyReserved: null,
  })
  const [summaryLoading, setSummaryLoading] = useState(true)
  const [reservationsProduct, setReservationsProduct] = useState(null)

  // Categories observed from real backend responses (backend has no /categories endpoint)
  const [knownCategories, setKnownCategories] = useState([])

  // Drawer & dialog states
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [isSavingProduct, setIsSavingProduct] = useState(false)

  const [productToDelete, setProductToDelete] = useState(null)
  const [isDeletingProduct, setIsDeletingProduct] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // Guards against out-of-order responses
  const listRequestIdRef = useRef(0)

  // Debounce product name search (~350ms) and reset pagination to page 0
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim()
      setDebouncedSearch((current) => {
        if (current !== next) {
          setPage(0)
        }
        return next
      })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timer)
  }, [searchInput])

  // Fetch accurate server-side inventory counts via size=1 queries
  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadSummary() {
      setSummaryLoading(true)
      try {
        const counts = await productService.getInventorySummary({ signal: controller.signal })
        if (active) {
          setSummary(counts)
        }
      } catch (error) {
        if (!isAbortError(error) && active) {
          setSummary({ total: null, lowStock: null, outOfStock: null, fullyReserved: null })
        }
      } finally {
        if (active) {
          setSummaryLoading(false)
        }
      }
    }

    loadSummary()
    return () => {
      active = false
      controller.abort()
    }
  }, [refreshKey])

  // Fetch active server-side product page (single-mode endpoint matching backend capabilities)
  useEffect(() => {
    const controller = new AbortController()
    const requestId = ++listRequestIdRef.current
    const params = { page, size: pageSize, sortBy }

    async function loadProducts() {
      setIsLoadingList(true)
      setListError('')

      try {
        let result
        if (debouncedSearch) {
          result = await productService.searchProductsPage(debouncedSearch, params, {
            signal: controller.signal,
          })
        } else if (category) {
          result = await productService.getProductsByCategoryPage(category, params, {
            signal: controller.signal,
          })
        } else if (stockView === 'low') {
          result = await productService.getLowStockProductsPage(LOW_STOCK_THRESHOLD, params, {
            signal: controller.signal,
          })
        } else if (stockView === 'reserved') {
          result = await productService.getFullyReservedProductsPage(params, {
            signal: controller.signal,
          })
        } else if (stockView === 'out') {
          result = await productService.getOutOfStockProductsPage(params, {
            signal: controller.signal,
          })
        } else {
          result = await productService.getProductsPage(params, { signal: controller.signal })
        }

        if (requestId !== listRequestIdRef.current) return

        setPageData(result)
        setHasLoadedOnce(true)

        // Track unique categories encountered across responses without fetching entire catalog
        if (result.content.length > 0) {
          setKnownCategories((existing) => {
            const nextSet = new Set(existing)
            let changed = false
            for (const item of result.content) {
              if (item?.category && !nextSet.has(item.category)) {
                nextSet.add(item.category)
                changed = true
              }
            }
            return changed ? [...nextSet].sort((a, b) => a.localeCompare(b)) : existing
          })
        }
      } catch (error) {
        if (isAbortError(error) || requestId !== listRequestIdRef.current) return
        setListError(error.message || 'Unable to load products. Please try again.')
        setHasLoadedOnce(true)
      } finally {
        if (requestId === listRequestIdRef.current) {
          setIsLoadingList(false)
        }
      }
    }

    loadProducts()
    return () => controller.abort()
  }, [stockView, debouncedSearch, category, sortBy, page, pageSize, refreshKey])

  const triggerRefresh = useCallback(() => {
    setRefreshKey((current) => current + 1)
  }, [])

  // Filter / toolbar handlers (single active backend mode, always resets to first page)
  const handleStockViewChange = (nextView) => {
    setSearchInput('')
    setDebouncedSearch('')
    setCategory('')
    setStockView(nextView)
    setPage(0)
  }

  const handleSearchChange = (value) => {
    setSearchInput(value)
    if (value.trim() && category) {
      setCategory('')
    }
  }

  const handleClearSearch = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setPage(0)
  }

  const handleCategoryChange = (nextCategory) => {
    setSearchInput('')
    setDebouncedSearch('')
    setCategory(nextCategory)
    if (nextCategory) {
      setStockView('all')
    }
    setPage(0)
  }

  const handleSortChange = (nextSort) => {
    setSortBy(nextSort)
    setPage(0)
  }

  const handlePageSizeChange = (nextSize) => {
    setPageSize(nextSize)
    setPage(0)
  }

  const handleResetFilters = () => {
    setStockView('all')
    setSearchInput('')
    setDebouncedSearch('')
    setCategory('')
    setSortBy('productId')
    setPage(0)
  }

  const hasActiveFilters = useMemo(
    () => Boolean(searchInput.trim() || category || stockView !== 'all' || sortBy !== 'productId'),
    [searchInput, category, stockView, sortBy],
  )

  const isFilteredView = Boolean(debouncedSearch || category || stockView !== 'all')
  const products = pageData.content
  const showInitialSkeleton = isLoadingList && !hasLoadedOnce
  const isRefreshing = isLoadingList && hasLoadedOnce
  const isSlowLoad = useDelayedFlag(isLoadingList, 4500)

  // Drawer handlers
  const handleOpenAddDrawer = () => {
    setEditingProduct(null)
    setIsDrawerOpen(true)
  }

  const handleOpenEditDrawer = (product) => {
    setEditingProduct(product)
    setIsDrawerOpen(true)
  }

  const handleCloseDrawer = () => {
    if (isSavingProduct) return
    setIsDrawerOpen(false)
    setEditingProduct(null)
  }

  const handleSaveProduct = async (productData) => {
    setIsSavingProduct(true)
    try {
      if (productData.productId) {
        const updated = await productService.updateProduct(productData.productId, productData)
        if (updated?.category) {
          setKnownCategories((existing) =>
            existing.includes(updated.category)
              ? existing
              : [...existing, updated.category].sort((a, b) => a.localeCompare(b)),
          )
        }
        toast.success('Product updated')
      } else {
        const created = await productService.createProduct(productData)
        if (created?.category) {
          setKnownCategories((existing) =>
            existing.includes(created.category)
              ? existing
              : [...existing, created.category].sort((a, b) => a.localeCompare(b)),
          )
        }
        toast.success('Product added successfully.')
      }

      setIsDrawerOpen(false)
      setEditingProduct(null)
      triggerRefresh()
    } catch (error) {
      if (error?.cause?.response?.status === 409) {
        triggerRefresh()
      }
      toast.error(error?.message || 'Unable to save product.')
      throw error
    } finally {
      setIsSavingProduct(false)
    }
  }

  // Delete handlers
  const handleOpenDeleteDialog = (product) => {
    setDeleteError('')
    setProductToDelete(product)
  }

  const handleCancelDelete = () => {
    if (isDeletingProduct) return
    setDeleteError('')
    setProductToDelete(null)
  }

  const handleConfirmDelete = async () => {
    if (!productToDelete || isDeletingProduct) return

    setIsDeletingProduct(true)
    setDeleteError('')
    try {
      await productService.deleteProduct(productToDelete.productId)
      const deletedLastOnPage = products.length === 1 && page > 0
      setProductToDelete(null)
      toast.success('Product deleted')
      if (deletedLastOnPage) {
        setPage((current) => Math.max(0, current - 1))
      } else {
        triggerRefresh()
      }
    } catch (error) {
      const message = error?.message || 'Unable to delete product. Please try again.'
      setDeleteError(message)
      toast.error(message)
    } finally {
      setIsDeletingProduct(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Compact page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h1 className="ei-page-heading">Products</h1>
          <p className="text-[14px] text-muted-foreground">
            Manage products and stock levels.
          </p>
        </div>

        <Button
          data-tour="add-product"
          onClick={handleOpenAddDrawer}
          disabled={isSavingProduct}
          className="w-full sm:w-auto"
        >
          <Plus strokeWidth={2.25} />
          <span>Add product</span>
        </Button>
      </div>

      {/* Compact server-backed inventory summary */}
      {isSlowLoad && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-md border border-border bg-surface-subtle px-4 py-2 text-[13px] text-muted-foreground"
        >
          The server is taking longer than usual to respond.
        </div>
      )}

      <InventorySummary
        summary={summary}
        loading={summaryLoading}
        activeView={debouncedSearch || category ? '' : stockView}
        onSelectView={handleStockViewChange}
      />

      {/* Main toolbar + data table container */}
      <div data-tour="products-table" className="overflow-hidden rounded-md border border-border bg-surface">
        <div data-tour="products-toolbar" className="p-4">
          <ProductFilters
            stockView={stockView}
            searchInput={searchInput}
            category={category}
            categories={knownCategories}
            sortBy={sortBy}
            hasActiveFilters={hasActiveFilters}
            onStockViewChange={handleStockViewChange}
            onSearchChange={handleSearchChange}
            onClearSearch={handleClearSearch}
            onCategoryChange={handleCategoryChange}
            onSortChange={handleSortChange}
            onReset={handleResetFilters}
          />
        </div>

        {/* Subtle background refresh status bar */}
        {isRefreshing && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 border-t border-border bg-surface-subtle/60 px-4 py-1.5 text-[12px] text-muted-foreground"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>Updating results…</span>
          </div>
        )}

        {/* Data region */}
        {showInitialSkeleton ? (
          <ProductsTableSkeleton rows={6} />
        ) : listError ? (
          <div className="border-t border-border p-4">
            <ErrorState
              title="Unable to load products"
              description={listError}
              onRetry={triggerRefresh}
            />
          </div>
        ) : products.length === 0 ? (
          <div className="border-t border-border p-4">
            {isFilteredView ? (
              <EmptyState
                icon={SearchX}
                title="No matching products"
                description="Try a different search or adjust your filters."
                className="border-0 bg-transparent"
                action={
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={PackageOpen}
                title="No products yet"
                description="Add your first product to start managing your inventory."
                className="border-0 bg-transparent"
                action={
                  <Button size="sm" onClick={handleOpenAddDrawer}>
                    <Plus strokeWidth={2.25} />
                    <span>Add product</span>
                  </Button>
                }
              />
            )}
          </div>
        ) : (
          <>
            <ProductTable
              products={products}
              sortBy={sortBy}
              onSortChange={handleSortChange}
              onEdit={handleOpenEditDrawer}
              onDelete={handleOpenDeleteDialog}
              onViewReservations={setReservationsProduct}
              isRefreshing={isRefreshing}
              disabled={isSavingProduct || isDeletingProduct}
            />

            {/* Mobile list */}
            <div className={isRefreshing ? 'opacity-70 ei-transition md:hidden' : 'md:hidden'}>
              {products.map((product) => (
                <ProductCard
                  key={product.productId}
                  product={product}
                  onEdit={handleOpenEditDrawer}
                  onDelete={handleOpenDeleteDialog}
                  onViewReservations={setReservationsProduct}
                  disabled={isSavingProduct || isDeletingProduct}
                />
              ))}
            </div>
          </>
        )}

        {/* Compact pagination footer (hidden when showing initial skeleton or fatal error) */}
        {!showInitialSkeleton && !listError && pageData.totalElements > 0 && (
          <Pagination
            currentPage={page}
            totalPages={pageData.totalPages}
            totalElements={pageData.totalElements}
            pageSize={pageSize}
            visibleCount={products.length}
            disabled={isLoadingList}
            onPageChange={setPage}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
      </div>

      {/* Add / Edit slide-over drawer */}
      <ProductForm
        open={isDrawerOpen}
        product={editingProduct}
        onSubmit={handleSaveProduct}
        onClose={handleCloseDrawer}
        isSubmitting={isSavingProduct}
      />

      {/* Delete confirmation dialog */}
      <DeleteModal
        product={productToDelete}
        isDeleting={isDeletingProduct}
        error={deleteError}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />

      {/* Active reservations drawer */}
      <ProductReservationsDrawer
        product={reservationsProduct}
        onClose={() => setReservationsProduct(null)}
      />
    </div>
  )
}

export default ProductsPage
