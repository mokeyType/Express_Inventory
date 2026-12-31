import { LOW_STOCK_THRESHOLD } from '@/services/productService'

/**
 * Derives semantic stock availability status:
 * - available <= 0 && reserved > 0  -> Fully reserved
 * - available <= 0 && reserved == 0 -> Out of stock
 * - 1..(LOW_STOCK_THRESHOLD - 1)    -> Low stock
 * - >= LOW_STOCK_THRESHOLD          -> In stock
 */
export function getStockStatus(availableStock, reservedStock = 0) {
  const available = Number(availableStock ?? 0)
  const reserved = Number(reservedStock ?? 0)

  if (available <= 0 && reserved > 0) {
    return { label: 'Fully reserved', variant: 'warning' }
  }
  if (available <= 0) {
    return { label: 'Out of stock', variant: 'error' }
  }
  if (available < LOW_STOCK_THRESHOLD) {
    return { label: 'Low stock', variant: 'warning' }
  }
  return { label: 'In stock', variant: 'success' }
}

export const SORT_OPTIONS = [
  { value: 'productId', label: 'Default (ID)' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'brand', label: 'Brand (A–Z)' },
  { value: 'category', label: 'Category (A–Z)' },
  { value: 'price', label: 'Price (Low–High)' },
  { value: 'availableStock', label: 'Available (Low–High)' },
  { value: 'reservedStock', label: 'Reserved (Low–High)' },
]
