import { LOW_STOCK_THRESHOLD } from '@/services/productService'

/**
 * Derives semantic stock availability status using the application's existing rule:
 * 0 = Out of stock, 1..(LOW_STOCK_THRESHOLD - 1) = Low stock, >= LOW_STOCK_THRESHOLD = In stock.
 */
export function getStockStatus(stock) {
  const qty = Number(stock ?? 0)

  if (qty <= 0) {
    return { label: 'Out of stock', variant: 'error' }
  }

  if (qty < LOW_STOCK_THRESHOLD) {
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
  { value: 'stock', label: 'Stock (Low–High)' },
]
