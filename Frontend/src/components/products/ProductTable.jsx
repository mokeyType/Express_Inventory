import { ArrowUp, Clock, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import { formatCurrency } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { getStockStatus } from './stockStatus'

const COLUMNS = [
  { key: 'name', label: 'Product', sortable: true, numeric: false },
  { key: 'brand', label: 'Brand', sortable: true, numeric: false, className: 'hidden xl:table-cell' },
  { key: 'category', label: 'Category', sortable: true, numeric: false, className: 'hidden lg:table-cell' },
  { key: 'price', label: 'Price', sortable: true, numeric: true },
  { key: 'availableStock', label: 'Available', sortable: true, numeric: true },
  { key: 'reservedStock', label: 'Reserved', sortable: true, numeric: true },
  { key: 'physical', label: 'Physical', sortable: false, numeric: true, className: 'hidden sm:table-cell' },
  { key: 'status', label: 'Status', sortable: false, numeric: false },
]

function ProductTable({
  products,
  sortBy,
  onSortChange,
  onEdit,
  onDelete,
  onViewReservations,
  isRefreshing = false,
  disabled = false,
}) {
  return (
    <div className="hidden md:block">
      <Table
        wrapperClassName={cn(
          'rounded-none border-0 border-t border-border',
          isRefreshing && 'opacity-70 ei-transition',
        )}
      >
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {COLUMNS.map((col) => {
              const isSorted = col.sortable && sortBy === col.key

              return (
                <TableHead
                  key={col.key}
                  numeric={col.numeric}
                  className={col.className}
                  aria-sort={isSorted ? 'ascending' : undefined}
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => onSortChange(col.key)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-sm text-[12px] font-medium ei-transition ei-focus-ring',
                        isSorted
                          ? 'text-foreground'
                          : 'text-muted-foreground hover:text-foreground',
                        col.numeric && 'ml-auto flex-row-reverse',
                      )}
                    >
                      <span>{col.label}</span>
                      {isSorted && (
                        <ArrowUp className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    col.label
                  )}
                </TableHead>
              )
            })}
            <TableHead className="w-12 text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {products.map((product) => {
            const available = product.availableStock ?? product.stock ?? 0
            const reserved = product.reservedStock ?? 0
            const physical = product.physicalStock ?? available + reserved
            const status = getStockStatus(available, reserved)

            return (
              <TableRow key={product.productId} className="h-[52px]">
                <TableCell className="min-w-[190px] max-w-[300px]">
                  <div className="flex flex-col gap-0.5">
                    <span className="truncate text-[13px] font-medium text-foreground">
                      {product.name}
                    </span>
                    <span className="truncate text-[12px] text-muted-foreground xl:hidden">
                      {product.brand}
                      <span className="lg:hidden"> · {product.category}</span>
                    </span>
                  </div>
                </TableCell>

                <TableCell className="hidden text-muted-foreground xl:table-cell">
                  <span className="truncate">{product.brand}</span>
                </TableCell>

                <TableCell className="hidden text-muted-foreground lg:table-cell">
                  <span className="truncate">{product.category}</span>
                </TableCell>

                <TableCell numeric className="font-medium text-foreground">
                  {formatCurrency(product.price, { maximumFractionDigits: 2 })}
                </TableCell>

                <TableCell numeric className="font-medium text-foreground">
                  {available}
                </TableCell>

                <TableCell numeric>
                  {reserved > 0 ? (
                    <button
                      type="button"
                      onClick={() => onViewReservations?.(product)}
                      className="inline-flex items-center gap-1 rounded-sm font-medium text-warning hover:underline ei-focus-ring tabular-nums"
                    >
                      {reserved}
                    </button>
                  ) : (
                    <span className="text-muted-foreground">0</span>
                  )}
                </TableCell>

                <TableCell numeric className="hidden text-muted-foreground sm:table-cell">
                  {physical}
                </TableCell>

                <TableCell>
                  <Badge variant={status.variant} dot>
                    {status.label}
                  </Badge>
                </TableCell>

                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled={disabled}
                        aria-label={`Actions for ${product.name}`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onSelect={() => onEdit(product)}>
                        <Pencil />
                        <span>Edit</span>
                      </DropdownMenuItem>
                      {reserved > 0 && (
                        <DropdownMenuItem onSelect={() => onViewReservations?.(product)}>
                          <Clock />
                          <span>View reservations</span>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        destructive
                        disabled={reserved > 0}
                        onSelect={() => onDelete(product)}
                      >
                        <Trash2 />
                        <span>{reserved > 0 ? 'Delete (reserved)' : 'Delete'}</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

export default ProductTable
