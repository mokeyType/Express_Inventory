/**
 * Shared display formatters for ExpressInventory (INR currency, dates, times, numbers).
 * Reused across future page phases to eliminate duplicated helper definitions.
 */

export function formatCurrency(value, { maximumFractionDigits = 0 } = {}) {
  const numeric = Number(value ?? 0)
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits,
  }).format(Number.isFinite(numeric) ? numeric : 0)
}

export function formatCompactNumber(value) {
  const numeric = Number(value ?? 0)
  return new Intl.NumberFormat('en-IN', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number.isFinite(numeric) ? numeric : 0)
}

export function formatDate(dateValue, options = { day: '2-digit', month: 'short', year: 'numeric' }) {
  if (!dateValue) return '—'
  const date = new Date(`${dateValue}T00:00:00`)
  if (Number.isNaN(date.getTime())) return String(dateValue)
  return new Intl.DateTimeFormat('en-IN', options).format(date)
}

export function formatTime(timeValue) {
  if (!timeValue) return 'Not recorded'
  const [hours = '00', minutes = '00'] = String(timeValue).split(':')
  const date = new Date(`2000-01-01T${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}:00`)
  if (Number.isNaN(date.getTime())) return String(timeValue)
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
