import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Eye, Loader2, Plus, Receipt, SlidersHorizontal, X } from 'lucide-react'
import { useState } from 'react'
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import { formatCurrency, formatDate, formatTime } from '@/lib/formatters'
import { getSaleTotal } from './analyticsUtils'

const PAGE_SIZES = [5, 10, 20]

const HISTORY_MODES = [
  { value: 'overviewRange', label: 'Overview date range' },
  { value: 'allSales', label: 'All sales' },
  { value: 'saleId', label: 'Sale ID' },
  { value: 'particularDate', label: 'Specific date' },
  { value: 'product', label: 'Specific product' },
]

/**
 * Full-width recent sales and searchable sales-history table.
 * Preserves all existing backend filtering endpoints behind a compact toggle toolbar.
 */
function RecentSalesTable({
  sales,
  totalElements,
  totalPages,
  page,
  pageSize,
  rangeCaption,
  historyMode,
  saleIdQuery,
  specificDate,
  productIdFilter,
  productOptions,
  loading,
  hasLoadedOnce,
  error,
  onModeChange,
  onSaleIdChange,
  onSpecificDateChange,
  onProductFilterChange,
  onResetHistoryFilters,
  onPageChange,
  onPageSizeChange,
  onRetry,
  onViewDetails,
}) {
  const [filtersOpen, setFiltersOpen] = useState(false)
  const isCustomFilter = historyMode !== 'overviewRange'
  const showSkeleton = loading && !hasLoadedOnce
  const isRefreshing = loading && hasLoadedOnce

  const startItem = totalElements === 0 ? 0 : page * pageSize + 1
  const endItem = totalElements === 0 ? 0 : Math.min(startItem + sales.length - 1, totalElements)

  const scopeLabel =
    historyMode === 'overviewRange'
      ? rangeCaption
      : historyMode === 'allSales'
        ? 'All recorded sales'
        : historyMode === 'saleId' && saleIdQuery
          ? `Sale #${saleIdQuery}`
          : historyMode === 'particularDate' && specificDate
            ? formatDate(specificDate)
            : historyMode === 'product' && productIdFilter
              ? 'Filtered by product'
              : 'Sales history'

  return (
    <section
      id="sales-history"
      data-tour="sales-history"
      aria-labelledby="recent-sales-heading"
      className="flex min-w-0 scroll-mt-20 flex-col overflow-hidden rounded-md border border-border bg-surface"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 id="recent-sales-heading" className="ei-section-heading">
            Recent sales
          </h2>
          <p className="text-[13px] text-muted-foreground">{scopeLabel}</p>
        </div>

        <div className="flex items-center gap-2">
          {isCustomFilter && (
            <Button variant="ghost" size="sm" onClick={onResetHistoryFilters}>
              <X className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>
          )}
          <Button
            variant={filtersOpen || isCustomFilter ? 'subtle' : 'outline'}
            size="sm"
            onClick={() => setFiltersOpen((current) => !current)}
            aria-expanded={filtersOpen}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
          </Button>
        </div>
      </div>

      {/* Collapsible compact sales history filters */}
      {(filtersOpen || isCustomFilter) && (
        <div className="flex flex-col gap-2 border-t border-border bg-surface-subtle/50 px-5 py-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Select value={historyMode} onValueChange={onModeChange}>
            <SelectTrigger size="sm" aria-label="Sales filter type" className="w-full sm:w-[184px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {HISTORY_MODES.map((mode) => (
                <SelectItem key={mode.value} value={mode.value}>
                  {mode.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {historyMode === 'saleId' && (
            <Input
              type="text"
              size="sm"
              inputMode="numeric"
              value={saleIdQuery}
              onChange={(event) => onSaleIdChange(event.target.value.replace(/[^\d]/g, ''))}
              placeholder="Enter Sale ID..."
              aria-label="Sale ID"
              className="w-full sm:w-[160px] tabular-nums"
            />
          )}

          {historyMode === 'particularDate' && (
            <Input
              type="date"
              size="sm"
              value={specificDate}
              onChange={(event) => onSpecificDateChange(event.target.value)}
              aria-label="Specific sale date"
              className="w-full sm:w-[160px] tabular-nums"
            />
          )}

          {historyMode === 'product' && (
            <Select value={productIdFilter || '__none__'} onValueChange={(v) => onProductFilterChange(v === '__none__' ? '' : v)}>
              <SelectTrigger size="sm" aria-label="Filter by product" className="w-full sm:w-[220px]">
                <SelectValue placeholder="Select product" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Select product</SelectItem>
                {productOptions.map((product) => (
                  <SelectItem key={product.id} value={String(product.id)}>
                    {product.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      )}

      {isRefreshing && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 border-t border-border bg-surface-subtle/60 px-5 py-1.5 text-[12px] text-muted-foreground"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>Updating sales…</span>
        </div>
      )}

      {/* Table / states */}
      {showSkeleton ? (
        <div className="border-t border-border">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="flex h-12 items-center justify-between gap-4 border-b border-border px-5 last:border-b-0"
            >
              <Skeleton className="h-3.5 w-16" />
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="hidden h-3.5 w-12 sm:block" />
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-7 w-16 rounded-sm" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="border-t border-border p-4">
          <ErrorState title="Unable to load sales" description={error} onRetry={onRetry} />
        </div>
      ) : sales.length === 0 ? (
        <div className="border-t border-border p-4">
          {historyMode === 'allSales' ? (
            <EmptyState
              icon={Receipt}
              title="No sales recorded yet"
              description="Record your first sale to start tracking business performance."
              className="border-0 bg-transparent"
              action={
                <Button asChild size="sm">
                  <Link to="/sales">
                    <Plus strokeWidth={2.25} />
                    <span>New sale</span>
                  </Link>
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Receipt}
              title="No sales in this period"
              description="Try selecting a different date range or adjust your filters."
              className="border-0 bg-transparent"
            />
          )}
        </div>
      ) : (
        <Table
          wrapperClassName={
            isRefreshing
              ? 'rounded-none border-0 border-t border-border opacity-70 ei-transition'
              : 'rounded-none border-0 border-t border-border'
          }
        >
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Sale ID</TableHead>
              <TableHead>Date &amp; time</TableHead>
              <TableHead numeric className="hidden sm:table-cell">
                Line items
              </TableHead>
              <TableHead numeric>Amount</TableHead>
              <TableHead className="w-[100px] text-right">
                <span className="sr-only">Details</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sales.map((sale) => (
              <TableRow key={sale.saleId} className="h-12">
                <TableCell className="font-medium text-foreground tabular-nums">
                  #{sale.saleId}
                </TableCell>
                <TableCell className="text-muted-foreground tabular-nums">
                  {sale.saleDate ? formatDate(sale.saleDate) : '—'}
                  {sale.saleTime && (
                    <span className="hidden md:inline"> · {formatTime(sale.saleTime)}</span>
                  )}
                </TableCell>
                <TableCell numeric className="hidden text-muted-foreground sm:table-cell">
                  {sale.itemCount ?? (Array.isArray(sale.items) ? sale.items.length : 0)}
                </TableCell>
                <TableCell numeric className="font-medium text-foreground">
                  {formatCurrency(getSaleTotal(sale), { maximumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewDetails(sale.saleId)}
                    aria-label={`View details for sale ${sale.saleId}`}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Details</span>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* Pagination */}
      {!showSkeleton && !error && totalElements > 0 && (
        <div className="flex flex-col gap-3 border-t border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[12px] text-muted-foreground tabular-nums">
            Showing {startItem}–{endItem} of {totalElements.toLocaleString('en-IN')}
          </span>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-muted-foreground">Rows</span>
              <Select
                value={String(pageSize)}
                onValueChange={(value) => onPageSizeChange(Number(value))}
                disabled={loading}
              >
                <SelectTrigger size="sm" aria-label="Rows per page" className="w-[66px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZES.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[12px] text-muted-foreground tabular-nums">
                Page {page + 1} of {Math.max(1, totalPages)}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon-sm"
                  disabled={loading || page <= 0}
                  onClick={() => onPageChange(page - 1)}
                  aria-label="Previous sales page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  disabled={loading || page >= totalPages - 1}
                  onClick={() => onPageChange(page + 1)}
                  aria-label="Next sales page"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default RecentSalesTable
