import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock } from 'lucide-react'
import { Button } from '@/components/ui'
import { usePendingSales } from '@/context/usePendingSales'
import { formatCurrency } from '@/lib/formatters'
import { LOW_STOCK_THRESHOLD, productService } from '@/services/productService'
import { isAbortError, salesService } from '@/services/salesService'
import { useDelayedFlag } from '@/lib/useDelayedFlag'
import DashboardHeader from '@/components/dashboard/DashboardHeader'
import DashboardCards from '@/components/dashboard/DashboardCards'
import RevenueChart from '@/components/dashboard/RevenueChart'
import SalesVolumeChart from '@/components/dashboard/SalesVolumeChart'
import LowStockCard from '@/components/dashboard/LowStockCard'
import RecentSalesTable from '@/components/dashboard/RecentSalesTable'
import SalesDetailsModal from '@/components/dashboard/SalesDetailsModal'
import {
  buildDailySeries,
  computeOverviewMetrics,
  formatRangeCaption,
  getPresetRange,
} from '@/components/dashboard/analyticsUtils'

const DEFAULT_PRESET = 'last7'
const DEFAULT_HISTORY_PAGE_SIZE = 5
const LOW_STOCK_PREVIEW_SIZE = 6

function sortSalesMostRecent(sales) {
  return [...sales].sort((a, b) => {
    const dateCmp = String(b.saleDate || '').localeCompare(String(a.saleDate || ''))
    if (dateCmp !== 0) return dateCmp
    return Number(b.saleId || 0) - Number(a.saleId || 0)
  })
}

function groupProductSaleItems(items) {
  const bySaleId = new Map()
  for (const item of items) {
    const saleId = item.saleId ?? item.id
    const existing = bySaleId.get(saleId) || {
      saleId,
      saleDate: item.saleDate || '',
      saleTime: item.saleTime || '',
      items: [],
      itemCount: 0,
      totalAmount: 0,
    }
    existing.items.push(item)
    existing.itemCount += 1
    existing.totalAmount += Number(item.amount || 0)
    bySaleId.set(saleId, existing)
  }
  return sortSalesMostRecent([...bySaleId.values()])
}

function DashboardPage() {
  const { summary: pendingSummary } = usePendingSales()
  // Global overview date range (local timezone, never UTC-shifted)
  const initialRange = useMemo(() => getPresetRange(DEFAULT_PRESET), [])
  const [preset, setPreset] = useState(DEFAULT_PRESET)
  const [startDate, setStartDate] = useState(initialRange.startDate)
  const [endDate, setEndDate] = useState(initialRange.endDate)
  const [rangeError, setRangeError] = useState('')
  const [salesRefreshKey, setSalesRefreshKey] = useState(0)

  // Overview sales data (powers KPIs, revenue chart, volume chart, and overview table)
  const [rangeResult, setRangeResult] = useState({
    sales: [],
    totalElements: 0,
    isComplete: true,
    cappedAt: 500,
  })
  const [salesLoading, setSalesLoading] = useState(true)
  const [salesError, setSalesError] = useState('')
  const [salesHasLoadedOnce, setSalesHasLoadedOnce] = useState(false)

  // Independent current-inventory state (does NOT reload when sales date range changes)
  const [lowStockProducts, setLowStockProducts] = useState([])
  const [inventoryCounts, setInventoryCounts] = useState({ total: null, lowStock: null })
  const [inventoryLoading, setInventoryLoading] = useState(true)
  const [inventoryError, setInventoryError] = useState('')
  const [inventoryRefreshKey, setInventoryRefreshKey] = useState(0)

  // Recent sales / advanced sales-history state
  const [historyMode, setHistoryMode] = useState('overviewRange')
  const [saleIdQuery, setSaleIdQuery] = useState('')
  const [specificDate, setSpecificDate] = useState(initialRange.endDate)
  const [productIdFilter, setProductIdFilter] = useState('')
  const [historyPage, setHistoryPage] = useState(0)
  const [historyPageSize, setHistoryPageSize] = useState(DEFAULT_HISTORY_PAGE_SIZE)
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0)

  const [customHistory, setCustomHistory] = useState({
    sales: [],
    totalElements: 0,
    totalPages: 1,
  })
  const [customHistoryLoading, setCustomHistoryLoading] = useState(false)
  const [customHistoryError, setCustomHistoryError] = useState('')
  const [customHistoryLoadedOnce, setCustomHistoryLoadedOnce] = useState(false)

  // Lazy-loaded product options for "Filter by product" sales history mode
  const [productOptions, setProductOptions] = useState([])
  const productsLoadedRef = useRef(false)

  // Sale details modal
  const [selectedSaleId, setSelectedSaleId] = useState(null)

  // Stale-response guards
  const salesRequestIdRef = useRef(0)
  const historyRequestIdRef = useRef(0)

  // ---- 1. Fetch current inventory alerts independently ----
  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadInventoryAlerts() {
      setInventoryLoading(true)
      setInventoryError('')
      try {
        const [summary, lowStockPage] = await Promise.all([
          productService.getInventorySummary({ signal: controller.signal }),
          productService.getLowStockProductsPage(
            LOW_STOCK_THRESHOLD,
            { page: 0, size: LOW_STOCK_PREVIEW_SIZE, sortBy: 'availableStock' },
            { signal: controller.signal },
          ),
        ])

        if (!active) return
        setInventoryCounts({ total: summary.total, lowStock: summary.lowStock })
        setLowStockProducts(lowStockPage.content)
      } catch (error) {
        if (isAbortError(error) || !active) return
        setInventoryError(error?.message || 'Unable to load stock alerts.')
      } finally {
        if (active) setInventoryLoading(false)
      }
    }

    loadInventoryAlerts()
    return () => {
      active = false
      controller.abort()
    }
  }, [inventoryRefreshKey])

  // ---- 2. Fetch overview sales summary for the selected date range ----
  useEffect(() => {
    if (!startDate || !endDate || startDate > endDate) {
      return undefined
    }

    const controller = new AbortController()
    const requestId = ++salesRequestIdRef.current

    async function loadRangeSales() {
      setSalesLoading(true)
      setSalesError('')
      try {
        const result = await salesService.getRangeSalesSummary(startDate, endDate, {
          signal: controller.signal,
        })
        if (requestId !== salesRequestIdRef.current) return
        setRangeResult(result)
        setSalesHasLoadedOnce(true)
      } catch (error) {
        if (isAbortError(error) || requestId !== salesRequestIdRef.current) return
        setSalesError(error?.message || 'Unable to load sales analytics.')
        setSalesHasLoadedOnce(true)
      } finally {
        if (requestId === salesRequestIdRef.current) {
          setSalesLoading(false)
        }
      }
    }

    loadRangeSales()
    return () => controller.abort()
  }, [startDate, endDate, salesRefreshKey])

  // ---- 3. Lazy-load product dropdown options only when "Filter by product" is selected ----
  useEffect(() => {
    if (historyMode !== 'product' || productsLoadedRef.current) return undefined
    const controller = new AbortController()
    let active = true

    async function loadProductOptions() {
      try {
        const result = await productService.getProductsPage(
          { page: 0, size: 100, sortBy: 'name' },
          { signal: controller.signal },
        )
        if (!active) return
        productsLoadedRef.current = true
        setProductOptions(
          result.content.map((product) => ({ id: product.productId, name: product.name })),
        )
      } catch {
        // Non-fatal: selector remains empty until retried
      }
    }

    loadProductOptions()
    return () => {
      active = false
      controller.abort()
    }
  }, [historyMode])

  // ---- 4. Fetch custom sales-history views (only when deviating from overview range or capped) ----
  const needsServerHistoryFetch =
    historyMode !== 'overviewRange' || (!rangeResult.isComplete && salesHasLoadedOnce)

  useEffect(() => {
    if (!needsServerHistoryFetch) return undefined

    const controller = new AbortController()
    const requestId = ++historyRequestIdRef.current

    async function loadHistory() {
      setCustomHistoryLoading(true)
      setCustomHistoryError('')

      try {
        if (historyMode === 'overviewRange') {
          const page = await salesService.getSalesByDateRange(
            { date1: startDate, date2: endDate, page: historyPage, size: historyPageSize, sortBy: 'saleDate' },
            { signal: controller.signal },
          )
          if (requestId !== historyRequestIdRef.current) return
          setCustomHistory({
            sales: page?.content ?? [],
            totalElements: page?.totalElements ?? 0,
            totalPages: Math.max(1, page?.totalPages ?? 1),
          })
        } else if (historyMode === 'allSales') {
          const page = await salesService.getAllSales(
            { page: historyPage, size: historyPageSize, sortBy: 'saleId' },
            { signal: controller.signal },
          )
          if (requestId !== historyRequestIdRef.current) return
          setCustomHistory({
            sales: page?.content ?? [],
            totalElements: page?.totalElements ?? 0,
            totalPages: Math.max(1, page?.totalPages ?? 1),
          })
        } else if (historyMode === 'saleId') {
          const trimmed = saleIdQuery.trim()
          if (!trimmed) {
            if (requestId === historyRequestIdRef.current) {
              setCustomHistory({ sales: [], totalElements: 0, totalPages: 1 })
            }
            return
          }
          const sale = await salesService.getSaleById(trimmed, { signal: controller.signal })
          if (requestId !== historyRequestIdRef.current) return
          setCustomHistory({
            sales: sale ? [sale] : [],
            totalElements: sale ? 1 : 0,
            totalPages: 1,
          })
        } else if (historyMode === 'particularDate' && specificDate) {
          const list = await salesService.getSalesByDate(specificDate, {}, { signal: controller.signal })
          if (requestId !== historyRequestIdRef.current) return
          const sorted = sortSalesMostRecent(Array.isArray(list) ? list : [])
          const start = historyPage * historyPageSize
          setCustomHistory({
            sales: sorted.slice(start, start + historyPageSize),
            totalElements: sorted.length,
            totalPages: Math.max(1, Math.ceil(sorted.length / historyPageSize)),
          })
        } else if (historyMode === 'product') {
          if (!productIdFilter) {
            if (requestId === historyRequestIdRef.current) {
              setCustomHistory({ sales: [], totalElements: 0, totalPages: 1 })
            }
            return
          }
          const items = await salesService.getSalesByProduct(productIdFilter, {
            signal: controller.signal,
          })
          if (requestId !== historyRequestIdRef.current) return
          const grouped = groupProductSaleItems(Array.isArray(items) ? items : [])
          const start = historyPage * historyPageSize
          setCustomHistory({
            sales: grouped.slice(start, start + historyPageSize),
            totalElements: grouped.length,
            totalPages: Math.max(1, Math.ceil(grouped.length / historyPageSize)),
          })
        }
        setCustomHistoryLoadedOnce(true)
      } catch (error) {
        if (isAbortError(error) || requestId !== historyRequestIdRef.current) return
        setCustomHistory({ sales: [], totalElements: 0, totalPages: 1 })
        setCustomHistoryError(error?.message || 'Unable to load sales.')
        setCustomHistoryLoadedOnce(true)
      } finally {
        if (requestId === historyRequestIdRef.current) {
          setCustomHistoryLoading(false)
        }
      }
    }

    loadHistory()
    return () => controller.abort()
  }, [
    needsServerHistoryFetch,
    historyMode,
    startDate,
    endDate,
    saleIdQuery,
    specificDate,
    productIdFilter,
    historyPage,
    historyPageSize,
    historyRefreshKey,
  ])

  // Derived analytics
  const rangeCaption = useMemo(
    () => formatRangeCaption(preset, startDate, endDate),
    [preset, startDate, endDate],
  )

  const overviewMetrics = useMemo(
    () => computeOverviewMetrics(rangeResult.sales, rangeResult.totalElements),
    [rangeResult.sales, rangeResult.totalElements],
  )

  const dailySeries = useMemo(
    () =>
      buildDailySeries(rangeResult.sales, startDate, endDate, {
        fillZeros: rangeResult.isComplete,
      }),
    [rangeResult.sales, rangeResult.isComplete, startDate, endDate],
  )

  // Shared overview rows (zero duplicate fetch when rangeResult.isComplete === true)
  const sortedOverviewSales = useMemo(
    () => sortSalesMostRecent(rangeResult.sales),
    [rangeResult.sales],
  )

  const tableState = useMemo(() => {
    if (!needsServerHistoryFetch) {
      const start = historyPage * historyPageSize
      return {
        sales: sortedOverviewSales.slice(start, start + historyPageSize),
        totalElements: sortedOverviewSales.length,
        totalPages: Math.max(1, Math.ceil(sortedOverviewSales.length / historyPageSize)),
        loading: salesLoading,
        hasLoadedOnce: salesHasLoadedOnce,
        error: salesError,
      }
    }

    return {
      sales: customHistory.sales,
      totalElements: customHistory.totalElements,
      totalPages: customHistory.totalPages,
      loading: customHistoryLoading,
      hasLoadedOnce: customHistoryLoadedOnce,
      error: customHistoryError,
    }
  }, [
    needsServerHistoryFetch,
    sortedOverviewSales,
    historyPage,
    historyPageSize,
    salesLoading,
    salesHasLoadedOnce,
    salesError,
    customHistory,
    customHistoryLoading,
    customHistoryLoadedOnce,
    customHistoryError,
  ])

  // Handlers
  const handlePresetChange = (nextPreset) => {
    setPreset(nextPreset)
    setRangeError('')
    if (nextPreset !== 'custom') {
      const next = getPresetRange(nextPreset)
      setStartDate(next.startDate)
      setEndDate(next.endDate)
      if (historyMode === 'overviewRange') {
        setHistoryPage(0)
      }
    }
  }

  const handleCustomDateChange = (field, value) => {
    const nextStart = field === 'startDate' ? value : startDate
    const nextEnd = field === 'endDate' ? value : endDate

    if (field === 'startDate') setStartDate(value)
    if (field === 'endDate') setEndDate(value)

    if (nextStart && nextEnd && nextStart > nextEnd) {
      setRangeError('Start date cannot be after end date.')
      return
    }

    setRangeError('')
    if (historyMode === 'overviewRange') {
      setHistoryPage(0)
    }
  }

  const handleRetrySales = useCallback(() => {
    setSalesRefreshKey((current) => current + 1)
  }, [])

  const handleRetryInventory = useCallback(() => {
    setInventoryRefreshKey((current) => current + 1)
  }, [])

  const handleRetryHistory = useCallback(() => {
    if (!needsServerHistoryFetch) {
      handleRetrySales()
      return
    }
    setHistoryRefreshKey((current) => current + 1)
  }, [needsServerHistoryFetch, handleRetrySales])

  const handleModeChange = (nextMode) => {
    setHistoryMode(nextMode)
    setHistoryPage(0)
    setCustomHistoryError('')
  }

  const handleResetHistoryFilters = () => {
    setHistoryMode('overviewRange')
    setSaleIdQuery('')
    setProductIdFilter('')
    setHistoryPage(0)
    setCustomHistoryError('')
  }

  const isSlowLoad = useDelayedFlag(salesLoading || inventoryLoading, 4500)

  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader
        preset={preset}
        startDate={startDate}
        endDate={endDate}
        rangeError={rangeError}
        onPresetChange={handlePresetChange}
        onCustomDateChange={handleCustomDateChange}
      />

      {pendingSummary.pendingCount > 0 && (
        <div
          role="status"
          className={
            pendingSummary.overdueCount > 0
              ? 'flex flex-col gap-3 rounded-md border border-error-border bg-error-subtle px-4 py-3 sm:flex-row sm:items-center sm:justify-between'
              : 'flex flex-col gap-3 rounded-md border border-warning-border bg-warning-subtle px-4 py-3 sm:flex-row sm:items-center sm:justify-between'
          }
        >
          <div className="flex items-start gap-2.5 text-[13px] text-foreground">
            <Clock
              className={
                pendingSummary.overdueCount > 0
                  ? 'mt-0.5 h-4 w-4 shrink-0 text-error'
                  : 'mt-0.5 h-4 w-4 shrink-0 text-warning'
              }
              aria-hidden="true"
            />
            <span>
              <strong>
                {pendingSummary.pendingCount} pending{' '}
                {pendingSummary.pendingCount === 1 ? 'sale' : 'sales'}
              </strong>{' '}
              ({formatCurrency(pendingSummary.pendingAmount, { maximumFractionDigits: 2 })}, not
              included in revenue) holding reserved stock
              {pendingSummary.overdueCount > 0
                ? ` — ${pendingSummary.overdueCount} overdue (> 24h)`
                : ''}
              .
            </span>
          </div>
          <Button asChild variant="outline" size="sm" className="self-start bg-surface sm:self-auto">
            <Link to="/pending-sales">
              <span>Review pending</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      )}

      {isSlowLoad && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-md border border-border bg-surface-subtle px-4 py-2 text-[13px] text-muted-foreground"
        >
          The server is taking longer than usual to respond.
        </div>
      )}

      <div data-tour="dashboard-overview">
        <DashboardCards
          metrics={overviewMetrics}
          rangeCaption={rangeCaption}
          isComplete={rangeResult.isComplete}
          salesLoading={salesLoading}
          salesError={salesError}
          lowStockCount={inventoryCounts.lowStock}
          inventoryLoading={inventoryLoading}
          inventoryError={inventoryError}
        />
      </div>

      {/* Primary revenue chart */}
      <div data-tour="dashboard-analytics" className="flex flex-col gap-5">
        <RevenueChart
          data={dailySeries}
          totalRevenue={overviewMetrics.totalRevenue}
          rangeCaption={rangeCaption}
          isComplete={rangeResult.isComplete}
          loading={salesLoading}
          error={salesError}
          onRetry={handleRetrySales}
        />

        {/* Secondary analytics + current inventory alerts */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SalesVolumeChart
            data={dailySeries}
            rangeCaption={rangeCaption}
            loading={salesLoading}
            error={salesError}
            onRetry={handleRetrySales}
          />

          <LowStockCard
            products={lowStockProducts}
            totalLowStock={inventoryCounts.lowStock}
            totalProducts={inventoryCounts.total}
            loading={inventoryLoading}
            error={inventoryError}
            onRetry={handleRetryInventory}
          />
        </div>
      </div>

      {/* Full-width recent sales & preserved sales history filters */}
      <RecentSalesTable
        sales={tableState.sales}
        totalElements={tableState.totalElements}
        totalPages={tableState.totalPages}
        page={historyPage}
        pageSize={historyPageSize}
        rangeCaption={rangeCaption}
        historyMode={historyMode}
        saleIdQuery={saleIdQuery}
        specificDate={specificDate}
        productIdFilter={productIdFilter}
        productOptions={productOptions}
        loading={tableState.loading}
        hasLoadedOnce={tableState.hasLoadedOnce}
        error={tableState.error}
        onModeChange={handleModeChange}
        onSaleIdChange={(value) => {
          setSaleIdQuery(value)
          setHistoryPage(0)
        }}
        onSpecificDateChange={(value) => {
          setSpecificDate(value)
          setHistoryPage(0)
        }}
        onProductFilterChange={(value) => {
          setProductIdFilter(value)
          setHistoryPage(0)
        }}
        onResetHistoryFilters={handleResetHistoryFilters}
        onPageChange={setHistoryPage}
        onPageSizeChange={(nextSize) => {
          setHistoryPageSize(nextSize)
          setHistoryPage(0)
        }}
        onRetry={handleRetryHistory}
        onViewDetails={setSelectedSaleId}
      />

      <SalesDetailsModal
        saleId={selectedSaleId}
        onClose={() => setSelectedSaleId(null)}
      />
    </div>
  )
}

export default DashboardPage
