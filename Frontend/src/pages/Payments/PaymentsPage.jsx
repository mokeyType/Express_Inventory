import { useCallback, useEffect, useState } from 'react'
import { Banknote, QrCode, Receipt, RotateCcw } from 'lucide-react'
import {
  Badge,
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
import { formatCurrency } from '@/lib/formatters'
import { isAbortError } from '@/services/salesService'
import { paymentService } from '@/services/paymentService'
import Pagination from '@/components/products/Pagination'

function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function PaymentsPage() {
  const [paymentMethod, setPaymentMethod] = useState('ALL')
  const [saleId, setSaleId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [refreshKey, setRefreshKey] = useState(0)

  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const handleReset = () => {
    setPaymentMethod('ALL')
    setSaleId('')
    setStartDate('')
    setEndDate('')
    setPage(0)
  }

  const retry = useCallback(() => setRefreshKey((k) => k + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      if (startDate && endDate && startDate > endDate) {
        setError('Start date cannot be after end date.')
        setLoading(false)
        return
      }
      setLoading(true)
      setError('')
      try {
        const result = await paymentService.getPayments(
          {
            paymentMethod: paymentMethod === 'ALL' ? '' : paymentMethod,
            saleId: saleId.trim(),
            startDate,
            endDate,
            page,
            size: pageSize,
          },
          { signal: controller.signal },
        )
        setData({
          content: Array.isArray(result?.content) ? result.content : [],
          totalElements: result?.totalElements ?? 0,
          totalPages: Math.max(1, result?.totalPages ?? 1),
        })
      } catch (err) {
        if (!isAbortError(err)) {
          setError(err?.message || 'Unable to load payment history.')
        }
      } finally {
        setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [paymentMethod, saleId, startDate, endDate, page, pageSize, refreshKey])

  const hasFilters = Boolean(paymentMethod !== 'ALL' || saleId.trim() || startDate || endDate)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-0.5">
        <h1 className="ei-page-heading">Payment history</h1>
        <p className="text-[14px] text-muted-foreground">
          Confirmed Cash and UPI payments recorded manually after sale verification.
        </p>
      </div>

      <div data-tour="payments-overview" className="overflow-hidden rounded-md border border-border bg-surface">
        <div className="flex flex-wrap items-center gap-2.5 p-4">
          <Select
            value={paymentMethod}
            onValueChange={(value) => {
              setPaymentMethod(value)
              setPage(0)
            }}
          >
            <SelectTrigger className="w-[150px]" aria-label="Filter by payment method">
              <SelectValue placeholder="Method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All methods</SelectItem>
              <SelectItem value="CASH">Cash</SelectItem>
              <SelectItem value="UPI">UPI</SelectItem>
            </SelectContent>
          </Select>

          <Input
            type="number"
            min="1"
            placeholder="Sale ID"
            value={saleId}
            onChange={(e) => {
              setSaleId(e.target.value)
              setPage(0)
            }}
            className="w-[130px] tabular-nums"
            aria-label="Filter by sale ID"
          />

          <Input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value)
              setPage(0)
            }}
            className="w-[150px] tabular-nums"
            aria-label="Start date"
          />

          <Input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value)
              setPage(0)
            }}
            className="w-[150px] tabular-nums"
            aria-label="End date"
          />

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </Button>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col gap-2.5 border-t border-border p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : error ? (
          <div className="border-t border-border p-4">
            <ErrorState title="Unable to load payments" description={error} onRetry={retry} />
          </div>
        ) : data.content.length === 0 ? (
          <div className="border-t border-border p-4">
            <EmptyState
              icon={Receipt}
              title="No confirmed payments found"
              description={
                hasFilters
                  ? 'Try adjusting or clearing your filters.'
                  : 'Payments appear here once you manually confirm a Cash or UPI sale.'
              }
              className="border-0 bg-transparent"
            />
          </div>
        ) : (
          <Table wrapperClassName="rounded-none border-0 border-t border-border">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Payment</TableHead>
                <TableHead>Sale</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead numeric>Amount</TableHead>
                <TableHead>Confirmed by</TableHead>
                <TableHead>Confirmed at</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.content.map((p) => (
                <TableRow key={p.paymentId} className="h-[50px]">
                  <TableCell className="font-medium tabular-nums">#{p.paymentId}</TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">#{p.saleId}</TableCell>
                  <TableCell>
                    <Badge variant={p.paymentMethod === 'UPI' ? 'success' : 'neutral'}>
                      {p.paymentMethod === 'UPI' ? (
                        <QrCode className="h-3 w-3" />
                      ) : (
                        <Banknote className="h-3 w-3" />
                      )}
                      <span>{p.paymentMethod}</span>
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-[12px] text-muted-foreground">
                    {p.transactionReference || '—'}
                  </TableCell>
                  <TableCell numeric className="font-medium tabular-nums">
                    {formatCurrency(p.amount, { maximumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-[13px] text-muted-foreground">
                    {p.confirmedByName || p.confirmedByEmail || '—'}
                  </TableCell>
                  <TableCell className="text-[13px] text-muted-foreground tabular-nums">
                    {formatDateTime(p.confirmedAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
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

export default PaymentsPage
