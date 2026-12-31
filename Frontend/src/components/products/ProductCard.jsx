import { Clock, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui'
import { formatCurrency } from '@/lib/formatters'
import { getStockStatus } from './stockStatus'

function ProductCard({ product, onEdit, onDelete, onViewReservations, disabled = false }) {
  const available = product.availableStock ?? product.stock ?? 0
  const reserved = product.reservedStock ?? 0
  const physical = product.physicalStock ?? available + reserved
  const status = getStockStatus(available, reserved)

  return (
    <article className="flex items-start justify-between gap-3 border-t border-border px-4 py-3.5 first:border-t">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-col gap-0.5">
          <h3 className="truncate text-[14px] font-medium text-foreground">{product.name}</h3>
          <p className="truncate text-[12px] text-muted-foreground">
            {product.brand} · {product.category}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="text-[14px] font-semibold text-foreground tabular-nums">
            {formatCurrency(product.price, { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[12px] text-muted-foreground tabular-nums">
            Avail: <strong className="text-foreground">{available}</strong> · Res: {reserved} · Phys: {physical}
          </span>
          <Badge variant={status.variant} dot>
            {status.label}
          </Badge>
        </div>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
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
          <DropdownMenuItem destructive disabled={reserved > 0} onSelect={() => onDelete(product)}>
            <Trash2 />
            <span>{reserved > 0 ? 'Delete (reserved)' : 'Delete'}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </article>
  )
}

export default ProductCard
