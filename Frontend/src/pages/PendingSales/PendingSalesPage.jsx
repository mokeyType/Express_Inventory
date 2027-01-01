import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Banknote, Clock, QrCode, RefreshCw } from 'lucide-react'
import { Badge, Button, Card, EmptyState, ErrorState, Skeleton } from '@/components/ui'
import { formatCurrency } from '@/lib/formatters'
import { isAbortError, salesService } from '@/services/salesService'
import { usePendingSales } from '@/context/usePendingSales'
import Pagination from '@/components/products/Pagination'

function getAgeInfo(createdAt) {
  if (!createdAt) return { label: 'Unknown', tier: 'normal', variant: 'neutral' }
  const createdMs = new Date(createdAt).getTime()
  if (Number.isNaN(createdMs)) return { label: 'Unknown', tier: 'normal', variant: 'neutral' }

  const diffMin = Math.max(0, Math.floor((Date.now() - createdMs) / 60_000))
  const label =
    diffMin < 1
      ? 'Just now'
      : diffMin < 60
        ? `${diffMin}m ago`
        : diffMin < 1440
          ? `${Math.floor(diffMin / 60)}h ${diffMin % 60}m ago`
          : `${Math.floor(diffMin / 1440)}d ${Math.floor((diffMin % 1440) / 60)}h ago`

  if (diffMin >= 1440) {
    return { label, badge: 'Overdue for review', variant: 'error' }
  }
  if (diffMin >= 120) {
    return { label, badge: 'Pending > 2h', variant: 'warning' }
  }
  if (diffMin >= 30) {
    return { label, badge: 'Reminder', variant: 'warning' }
  }
  if (diffMin >= 5) {
    return { label, badge: 'Awaiting payment', variant: 'neutral' }
  }
  return { label, badge: 'Pending', variant: 'neutral' }
}

function PendingSalesPage() {
  const { summary, refreshSummary } = usePendingSales()
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const handleRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1)
    refreshSummary()
  }, [refreshSummary])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setLoading(true)
      setError('')
      try {
        const result = await salesService.getPendingSales(
          { page, size: pageSize },
          { signal: controller.signal },
        )
        setData({
          content: Array.isArray(result?.content) ? result.content : [],
          totalElements: result?.totalElements ?? 0,
          totalPages: Math.max(1, result?.totalPages ?? 1),
        })
      } catch (err) {
        if (!isAbortError(err)) {
          setError(err?.message || 'Unable to load pending sales.')
        }
      } finally {
        setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [page, pageSize, refreshKey])

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h1 className="ei-page-heading">Pending sales</h1>
          <p className="text-[14px] text-muted-foreground">
            Sales holding reserved stock until you manually confirm payment or cancel.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleRefresh} disabled={loading}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Summary strip */}
      <div data-tour="pending-sales-overview" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[12px] text-muted-foreground">Pending sales</p>
          <p className="mt-1 text-[22px] font-semibold text-foreground tabular-nums">
            {summary.pendingCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[12px] text-muted-foreground">Pending amount (not in revenue)</p>
          <p className="mt-1 text-[22px] font-semibold text-foreground tabular-nums">
            {formatCurrency(summary.pendingAmount, { maximumFractionDigits: 2 })}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[12px] text-muted-foreground">Overdue (&gt; 24 hours)</p>
          <p
            className={
              summary.overdueCount > 0
                ? 'mt-1 text-[22px] font-semibold text-error tabular-nums'
                : 'mt-1 text-[22px] font-semibold text-foreground tabular-nums'
            }
          >
            {summary.overdueCount}
          </p>
        </Card>
      </div>

      <div className="overflow-hidden rounded-md border border-border bg-surface">
        {loading ? (
          <div className="flex flex-col gap-3 p-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : error ? (
          <div className="p-4">
            <ErrorState title="Unable to load pending sales" description={error} onRetry={handleRefresh} />
          </div>
        ) : data.content.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No pending sales"
            description="All initiated sales have been confirmed or cancelled."
            className="border-0 bg-transparent"
            action={
              <Button asChild size="sm">
                <Link to="/sales">New sale</Link>
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {data.content.map((sale) => {
              const age = getAgeInfo(sale.createdAt)
              const isUpi = sale.paymentMethod === 'UPI'

              return (
                <li
                  key={sale.saleId}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-foreground tabular-nums">
                        Sale #{sale.saleId}
                      </span>
                      <Badge variant={age.variant} dot>
                        {age.badge}
                      </Badge>
                      <Badge variant="neutral">
                        {isUpi ? <QrCode className="h-3 w-3" /> : <Banknote className="h-3 w-3" />}
                        <span>{sale.paymentMethod || '—'}</span>
                      </Badge>
                    </div>
                    <p className="text-[13px] text-muted-foreground">
                      Started {age.label} · {sale.itemCount} {sale.itemCount === 1 ? 'product' : 'products'}
                      {sale.payeeUpiId ? ` · UPI: ${sale.payeeUpiId}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <span className="text-[16px] font-semibold text-foreground tabular-nums">
                      {formatCurrency(sale.totalAmount, { maximumFractionDigits: 2 })}
                    </span>
                    <Button asChild size="sm">
                      <Link to={`/sales/${sale.saleId}/payment`}>
                        <span>Review</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {!loading && !error && data.totalElements > 0 && (
          <Pagination
            currentPage={page}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            pageSize={pageSize}
            visibleCount={data.content.length}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(0)
            }}
          />
        )}
      </div>
    </div>
  )
}

export default PendingSalesPage
