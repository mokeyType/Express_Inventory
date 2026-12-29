import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'

const PAGE_SIZES = [10, 20, 50]

/**
 * Compact server-side table pagination footer.
 * Expects 0-indexed currentPage matching Spring Data Page responses.
 */
function Pagination({
  currentPage,
  totalPages,
  totalElements,
  pageSize,
  visibleCount,
  disabled = false,
  onPageChange,
  onPageSizeChange,
}) {
  const startItem = totalElements === 0 ? 0 : currentPage * pageSize + 1
  const endItem = totalElements === 0 ? 0 : Math.min(startItem + visibleCount - 1, totalElements)
  const displayPage = totalPages === 0 ? 1 : currentPage + 1
  const isFirst = currentPage <= 0
  const isLast = currentPage >= totalPages - 1

  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[13px] text-muted-foreground tabular-nums">
        {totalElements === 0
          ? 'No products to display'
          : `Showing ${startItem}–${endItem} of ${totalElements.toLocaleString('en-IN')}`}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-muted-foreground">Rows per page</span>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => onPageSizeChange(Number(value))}
            disabled={disabled}
          >
            <SelectTrigger size="sm" aria-label="Rows per page" className="w-[70px]">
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
            Page {displayPage} of {Math.max(1, totalPages)}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              disabled={disabled || isFirst}
              onClick={() => onPageChange(currentPage - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={disabled || isLast}
              onClick={() => onPageChange(currentPage + 1)}
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Pagination
