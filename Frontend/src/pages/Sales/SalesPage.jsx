import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Calendar, Clock, ShoppingCart, X } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import { formatCurrency } from '@/lib/formatters'
import { isAbortError, productService } from '@/services/productService'
import { paymentSettingsService } from '@/services/paymentSettingsService'
import { salesService } from '@/services/salesService'
import { usePendingSales } from '@/context/usePendingSales'
import { isUncertainOutcome } from '@/lib/errors'
import { useDelayedFlag } from '@/lib/useDelayedFlag'
import { cn } from '@/lib/utils'
import ProductCatalog from '@/components/sales/ProductCatalog'
import CurrentSalePanel from '@/components/sales/CurrentSalePanel'
import ClearSaleDialog from '@/components/sales/ClearSaleDialog'
import {
  calculateSaleSummary,
  getLocalDateString,
  getLocalTimeInputString,
} from '@/components/sales/posUtils'

const CATALOG_PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 350

function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `sale-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

function SalesPage() {
  const navigate = useNavigate()
  const { refreshSummary } = usePendingSales()

  // Sale date/time (informational preview defaults)
  const todayLocal = getLocalDateString()
  const [saleDate, setSaleDate] = useState(todayLocal)
  const [saleTime, setSaleTime] = useState(() => getLocalTimeInputString())
  const [, setTimeManuallyEdited] = useState(false)

  // Payment method state (loaded from /payment-settings)
  const [paymentMethod, setPaymentMethod] = useState('CASH')
  const [upiEnabled, setUpiEnabled] = useState(false)

  // Server-side catalog state
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('')
  const [knownCategories, setKnownCategories] = useState([])
  const [page, setPage] = useState(0)
  const [catalogRefreshKey, setCatalogRefreshKey] = useState(0)
  const [catalogPage, setCatalogPage] = useState({
    content: [],
    totalElements: 0,
    totalPages: 1,
    number: 0,
    size: CATALOG_PAGE_SIZE,
  })
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false)
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true)
  const [catalogError, setCatalogError] = useState('')

  // Single source of truth for current sale cart (in-memory only, scoped to session)
  const [selectedProducts, setSelectedProducts] = useState([])
  const [submitError, setSubmitError] = useState('')
  const [submitErrorUncertain, setSubmitErrorUncertain] = useState(false)
  const [stockConflicts, setStockConflicts] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [mobileCartOpen, setMobileCartOpen] = useState(false)

  // Load shopkeeper UPI payment availability once on mount
  useEffect(() => {
    const controller = new AbortController()
    paymentSettingsService
      .getSettings({ signal: controller.signal })
      .then((settings) => {
        setUpiEnabled(Boolean(settings?.upiEnabled && settings?.configured))
      })
      .catch(() => {
        setUpiEnabled(false)
      })
    return () => controller.abort()
  }, [])

  // Synchronous guards against stale catalog responses and duplicate sale submissions
  const catalogRequestIdRef = useRef(0)
  const submittingRef = useRef(false)
  const pendingSubmissionRef = useRef({ fingerprint: null, key: null, saleTime: null })

  // Debounce product name search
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

  // Warn before accidentally closing/reloading tab with items in the cart
  useEffect(() => {
    if (selectedProducts.length === 0) return undefined
    const handleBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [selectedProducts.length])

  // Fetch server-side product catalog page
  useEffect(() => {
    const controller = new AbortController()
    const requestId = ++catalogRequestIdRef.current
    const params = { page, size: CATALOG_PAGE_SIZE, sortBy: 'name' }

    async function loadCatalog() {
      setIsLoadingCatalog(true)
      setCatalogError('')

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
        } else {
          result = await productService.getProductsPage(params, { signal: controller.signal })
        }

        if (requestId !== catalogRequestIdRef.current) return

        setCatalogPage(result)
        setHasLoadedOnce(true)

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
        if (isAbortError(error) || requestId !== catalogRequestIdRef.current) return
        setCatalogError(error?.message || 'Unable to load products. Please try again.')
        setHasLoadedOnce(true)
      } finally {
        if (requestId === catalogRequestIdRef.current) {
          setIsLoadingCatalog(false)
        }
      }
    }

    loadCatalog()
    return () => controller.abort()
  }, [debouncedSearch, category, page, catalogRefreshKey])

  const refreshCatalog = useCallback(() => {
    setCatalogRefreshKey((current) => current + 1)
  }, [])

  // Refresh stock for items currently inside the sale after a backend rejection
  const refreshCartStock = useCallback(async (items) => {
    if (items.length === 0) return

    const results = await Promise.allSettled(
      items.map((item) => productService.getProductById(item.productId)),
    )

    const latestById = new Map()
    results.forEach((result) => {
      if (result.status === 'fulfilled' && result.value?.productId != null) {
        latestById.set(result.value.productId, result.value)
      }
    })

    if (latestById.size === 0) return

    setSelectedProducts((current) =>
      current.map((item) => {
        const fresh = latestById.get(item.productId)
        if (!fresh) return item
        return {
          ...item,
          stock: fresh.stock,
          price: fresh.price,
          name: fresh.name,
        }
      }),
    )
  }, [])

  const summary = useMemo(() => calculateSaleSummary(selectedProducts), [selectedProducts])

  const selectedQuantitiesById = useMemo(() => {
    const map = {}
    for (const item of selectedProducts) {
      map[item.productId] = Number(item.quantity) || 0
    }
    return map
  }, [selectedProducts])

  const hasInvalidCartItems = useMemo(
    () =>
      selectedProducts.some((item) => {
        const qty = Number(item.quantity)
        return (
          item.quantity === '' ||
          !Number.isInteger(qty) ||
          qty < 1 ||
          qty > Number(item.stock ?? 0)
        )
      }),
    [selectedProducts],
  )

  const canSubmit =
    Boolean(saleDate) &&
    selectedProducts.length > 0 &&
    !hasInvalidCartItems &&
    !isSubmitting

  // Product & cart handlers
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
    setPage(0)
  }

  const handleResetFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setCategory('')
    setPage(0)
  }

  const handleAddProduct = (product) => {
    const availableStock = Number(product.stock ?? 0)
    if (availableStock <= 0 || isSubmitting) return

    setSubmitError('')
    setSubmitErrorUncertain(false)
    setSelectedProducts((current) => {
      const existing = current.find((item) => item.productId === product.productId)
      if (!existing) {
        return [
          ...current,
          {
            productId: product.productId,
            name: product.name,
            brand: product.brand,
            category: product.category,
            price: product.price,
            stock: availableStock,
            quantity: 1,
          },
        ]
      }

      const currentQty = Number(existing.quantity) || 0
      if (currentQty >= availableStock) {
        return current
      }

      return current.map((item) =>
        item.productId === product.productId
          ? {
              ...item,
              stock: availableStock,
              price: product.price,
              quantity: Math.min(currentQty + 1, availableStock),
            }
          : item,
      )
    })
  }

  const handleQuantityChange = (productId, nextQuantity) => {
    setSubmitError('')
    setSubmitErrorUncertain(false)
    setSelectedProducts((current) =>
      current.map((item) => {
        if (item.productId !== productId) return item
        if (nextQuantity === '') {
          return { ...item, quantity: '' }
        }
        return { ...item, quantity: nextQuantity }
      }),
    )
  }

  const handleRemoveProduct = (productId) => {
    setSubmitError('')
    setSubmitErrorUncertain(false)
    setSelectedProducts((current) => current.filter((item) => item.productId !== productId))
  }

  const handleRequestClearSale = () => {
    if (selectedProducts.length === 0 || isSubmitting) return
    if (selectedProducts.length === 1) {
      setSelectedProducts([])
      setSubmitError('')
      return
    }
    setClearDialogOpen(true)
  }

  const handleConfirmClearSale = () => {
    setSelectedProducts([])
    setSubmitError('')
    setSubmitErrorUncertain(false)
    setClearDialogOpen(false)
  }

  const handleCompleteSale = async () => {
    if (submittingRef.current || !canSubmit) return

    const cartItems = selectedProducts.map((item) => ({
      productId: item.productId,
      quantity: Number(item.quantity),
    }))
    const sortedKeyItems = [...cartItems].sort((a, b) => a.productId - b.productId)
    const payloadFingerprint = JSON.stringify({
      paymentMethod,
      items: sortedKeyItems,
    })
    if (
      pendingSubmissionRef.current.fingerprint !== payloadFingerprint ||
      !pendingSubmissionRef.current.key
    ) {
      pendingSubmissionRef.current = {
        fingerprint: payloadFingerprint,
        key: generateIdempotencyKey(),
        saleTime: null,
      }
    }
    const idempotencyKey = pendingSubmissionRef.current.key
    const requestPayload = {
      paymentMethod,
      items: cartItems,
    }

    submittingRef.current = true
    setIsSubmitting(true)
    setSubmitError('')
    setSubmitErrorUncertain(false)
    setStockConflicts(null)

    try {
      const response = await salesService.initiateSale(requestPayload, { idempotencyKey })
      pendingSubmissionRef.current = { fingerprint: null, key: null, saleTime: null }
      setSelectedProducts([])
      setMobileCartOpen(false)
      refreshSummary()
      // Only navigate to payment/QR screen AFTER reservation transaction commits.
      navigate(`/sales/${response.saleId}/payment`, { replace: true })
    } catch (error) {
      const status = error?.cause?.response?.status
      const message = error?.message || ''
      const serverConflicts = Array.isArray(error?.conflicts) ? error.conflicts : null

      if (isUncertainOutcome(error)) {
        // Keep idempotency key intact so retry recovers the same pending sale safely.
        setSubmitErrorUncertain(true)
        setSubmitError(
          'Your selected products and idempotency key have been preserved. Check Pending sales before retrying.',
        )
      } else if (status === 409) {
        // Definitive rollback (insufficient stock / idempotency conflict): preserve cart & use fresh key on retry.
        pendingSubmissionRef.current = { fingerprint: null, key: null, saleTime: null }
        setSubmitErrorUncertain(false)
        setStockConflicts(serverConflicts)
        setSubmitError(
          message || 'Some products no longer have enough available stock. Adjust quantities and try again.',
        )
        if (serverConflicts && serverConflicts.length > 0) {
          const byId = new Map(serverConflicts.map((c) => [c.productId, c.availableQuantity]))
          setSelectedProducts((current) =>
            current.map((item) =>
              byId.has(item.productId)
                ? { ...item, stock: byId.get(item.productId), availableStock: byId.get(item.productId) }
                : item,
            ),
          )
        } else {
          await refreshCartStock(selectedProducts)
        }
        refreshCatalog()
      } else if (status === 400 || status === 404) {
        pendingSubmissionRef.current = { fingerprint: null, key: null, saleTime: null }
        setSubmitErrorUncertain(false)
        setSubmitError(message || 'Review your selected products and payment method and try again.')
        refreshCatalog()
      } else {
        pendingSubmissionRef.current = { fingerprint: null, key: null, saleTime: null }
        setSubmitErrorUncertain(false)
        setSubmitError(message || 'Unable to initiate this sale. Please try again.')
      }
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  const hasActiveFilters = Boolean(searchInput.trim() || category)
  const isFiltered = Boolean(debouncedSearch || category)
  const showInitialSkeleton = isLoadingCatalog && !hasLoadedOnce
  const isRefreshing = isLoadingCatalog && hasLoadedOnce
  const isSlowCatalog = useDelayedFlag(isLoadingCatalog, 4500)

  return (
    <div className="flex flex-col gap-5 pb-24 lg:pb-0">
      {isSlowCatalog && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-md border border-border bg-surface-subtle px-4 py-2 text-[13px] text-muted-foreground"
        >
          The server is taking longer than usual to respond.
        </div>
      )}
      {/* Compact page header with sale date & time controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-0.5">
          <h1 className="ei-page-heading">New sale</h1>
          <p className="text-[14px] text-muted-foreground">
            Select products to create a sale.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <Calendar
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="saleDate"
              type="date"
              size="sm"
              value={saleDate}
              max={todayLocal}
              disabled={isSubmitting}
              onChange={(event) => setSaleDate(event.target.value)}
              aria-label="Sale date"
              className="w-[152px] pl-8 tabular-nums"
            />
          </div>

          <div className="relative flex items-center">
            <Clock
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="saleTime"
              type="time"
              size="sm"
              value={saleTime}
              disabled={isSubmitting}
              onChange={(event) => {
                setSaleTime(event.target.value)
                setTimeManuallyEdited(true)
              }}
              aria-label="Sale time"
              className="w-[120px] pl-8 tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Two-column desktop POS workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(340px,1fr)] lg:items-start">
        <div data-tour="sales-catalog" className="min-w-0">
        <ProductCatalog
          products={catalogPage.content}
          page={page}
          totalPages={catalogPage.totalPages}
          totalElements={catalogPage.totalElements}
          pageSize={CATALOG_PAGE_SIZE}
          searchInput={searchInput}
          category={category}
          categories={knownCategories}
          isFiltered={isFiltered}
          hasActiveFilters={hasActiveFilters}
          showInitialSkeleton={showInitialSkeleton}
          isRefreshing={isRefreshing}
          error={catalogError}
          selectedQuantitiesById={selectedQuantitiesById}
          disabled={isSubmitting}
          onSearchChange={handleSearchChange}
          onClearSearch={handleClearSearch}
          onCategoryChange={handleCategoryChange}
          onResetFilters={handleResetFilters}
          onRetry={refreshCatalog}
          onPageChange={setPage}
          onAddProduct={handleAddProduct}
        />
        </div>

        {/* Desktop sticky Current sale panel */}
        <aside
          aria-label="Current sale"
          data-tour="current-sale-panel"
          className="hidden overflow-hidden rounded-md border border-border bg-surface lg:sticky lg:top-[76px] lg:flex lg:max-h-[calc(100vh-100px)] lg:flex-col"
        >
          <CurrentSalePanel
            items={selectedProducts}
            summary={summary}
            paymentMethod={paymentMethod}
            upiEnabled={upiEnabled}
            onPaymentMethodChange={setPaymentMethod}
            error={submitError}
            errorUncertain={submitErrorUncertain}
            conflicts={stockConflicts}
            canSubmit={canSubmit}
            isSubmitting={isSubmitting}
            onQuantityChange={handleQuantityChange}
            onRemoveProduct={handleRemoveProduct}
            onCompleteSale={handleCompleteSale}
            onClearSale={handleRequestClearSale}
          />
        </aside>
      </div>

      {/* Mobile persistent bottom bar */}
      <div data-tour="mobile-cart-bar" className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3 lg:hidden">
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="text-[12px] text-muted-foreground tabular-nums">
            {summary.totalQuantity} {summary.totalQuantity === 1 ? 'item' : 'items'}
          </span>
          <span className="text-[18px] font-semibold text-foreground tabular-nums">
            {formatCurrency(summary.totalAmount, { maximumFractionDigits: 2 })}
          </span>
        </div>

        <Button onClick={() => setMobileCartOpen(true)} className="shrink-0">
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          <span>View sale</span>
        </Button>
      </div>

      {/* Mobile Current sale drawer */}
      <DialogPrimitive.Root open={mobileCartOpen} onOpenChange={setMobileCartOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay
            className={cn(
              'fixed inset-0 z-50 bg-overlay lg:hidden',
              'ei-transition data-[state=closed]:opacity-0 data-[state=open]:opacity-100',
            )}
          />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-x-0 bottom-0 z-[55] flex h-[85vh] flex-col overflow-hidden rounded-t-md border-t border-border bg-surface text-foreground shadow-dialog focus:outline-none lg:hidden"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3.5">
              <div className="flex items-baseline gap-2">
                <DialogPrimitive.Title className="text-[16px] font-semibold text-foreground">
                  Current sale
                </DialogPrimitive.Title>
                <span className="text-[12px] text-muted-foreground tabular-nums">
                  {summary.totalQuantity} {summary.totalQuantity === 1 ? 'item' : 'items'}
                </span>
              </div>
              <DialogPrimitive.Close
                aria-label="Close current sale"
                className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted-foreground ei-transition hover:bg-surface-subtle hover:text-foreground ei-focus-ring"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            <div className="min-h-0 flex-1">
              <CurrentSalePanel
                items={selectedProducts}
                summary={summary}
                paymentMethod={paymentMethod}
                upiEnabled={upiEnabled}
                onPaymentMethodChange={setPaymentMethod}
                error={submitError}
                errorUncertain={submitErrorUncertain}
                conflicts={stockConflicts}
                canSubmit={canSubmit}
                isSubmitting={isSubmitting}
                showHeader={false}
                onQuantityChange={handleQuantityChange}
                onRemoveProduct={handleRemoveProduct}
                onCompleteSale={handleCompleteSale}
                onClearSale={handleRequestClearSale}
              />
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Clear multi-item sale confirmation */}
      <ClearSaleDialog
        open={clearDialogOpen}
        itemCount={selectedProducts.length}
        onCancel={() => setClearDialogOpen(false)}
        onConfirm={handleConfirmClearSale}
      />
    </div>
  )
}

export default SalesPage
