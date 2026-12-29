/**
 * Pure helper utilities for the Point of Sale workspace.
 * Uses integer minor units (paise) to avoid floating-point rounding drift.
 */

export function toPaise(price) {
  const numeric = Number(price)
  if (!Number.isFinite(numeric)) return 0
  return Math.round(numeric * 100)
}

export function fromPaise(paise) {
  return paise / 100
}

export function calculateLineAmountPaise(price, quantity) {
  const qty = Number.isInteger(quantity) && quantity > 0 ? quantity : 0
  return toPaise(price) * qty
}

export function calculateSaleSummary(items) {
  let totalQuantity = 0
  let totalPaise = 0

  for (const item of items) {
    const qty = Number(item.quantity)
    const validQty = Number.isInteger(qty) && qty > 0 ? qty : 0
    totalQuantity += validQty
    totalPaise += toPaise(item.price) * validQty
  }

  return {
    uniqueProducts: items.length,
    totalQuantity,
    totalPaise,
    totalAmount: fromPaise(totalPaise),
  }
}

export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getLocalTimeInputString(date = new Date()) {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

export function toApiTimeString(timeInput) {
  if (!timeInput) {
    const now = new Date()
    const hours = String(now.getHours()).padStart(2, '0')
    const minutes = String(now.getMinutes()).padStart(2, '0')
    const seconds = String(now.getSeconds()).padStart(2, '0')
    return `${hours}:${minutes}:${seconds}`
  }

  const parts = String(timeInput).split(':')
  const hours = (parts[0] || '00').padStart(2, '0')
  const minutes = (parts[1] || '00').padStart(2, '0')
  const seconds = (parts[2] || '00').padStart(2, '0')
  return `${hours}:${minutes}:${seconds}`
}
