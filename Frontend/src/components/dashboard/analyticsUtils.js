/**
 * Local-timezone date helpers and integer-paise financial analytics utilities.
 * Never uses Date.prototype.toISOString() for calendar dates to prevent UTC shifts.
 */

export const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last7', label: 'Last 7 days' },
  { id: 'last30', label: 'Last 30 days' },
  { id: 'thisMonth', label: 'This month' },
  { id: 'lastMonth', label: 'Last month' },
  { id: 'custom', label: 'Custom range' },
]

export function toLocalDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseLocalDate(dateString) {
  const [year, month, day] = String(dateString).split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1)
}

export function addDays(dateString, delta) {
  const date = parseLocalDate(dateString)
  date.setDate(date.getDate() + delta)
  return toLocalDateString(date)
}

export function getPresetRange(preset) {
  const today = new Date()
  const todayStr = toLocalDateString(today)

  switch (preset) {
    case 'today':
      return { startDate: todayStr, endDate: todayStr }
    case 'yesterday': {
      const yesterday = addDays(todayStr, -1)
      return { startDate: yesterday, endDate: yesterday }
    }
    case 'last30':
      return { startDate: addDays(todayStr, -29), endDate: todayStr }
    case 'thisMonth': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1)
      return { startDate: toLocalDateString(start), endDate: todayStr }
    }
    case 'lastMonth': {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      const end = new Date(today.getFullYear(), today.getMonth(), 0)
      return { startDate: toLocalDateString(start), endDate: toLocalDateString(end) }
    }
    case 'last7':
    default:
      return { startDate: addDays(todayStr, -6), endDate: todayStr }
  }
}

export function getPresetLabel(preset) {
  return DATE_PRESETS.find((item) => item.id === preset)?.label || 'Custom range'
}

export function formatShortDateLabel(dateString) {
  const date = parseLocalDate(dateString)
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
  }).format(date)
}

export function formatRangeCaption(preset, startDate, endDate) {
  if (preset !== 'custom') {
    return getPresetLabel(preset)
  }
  if (!startDate || !endDate) return 'Custom range'
  if (startDate === endDate) return formatShortDateLabel(startDate)
  return `${formatShortDateLabel(startDate)} – ${formatShortDateLabel(endDate)}`
}

export function enumerateDates(startDate, endDate, maxDays = 120) {
  const dates = []
  let cursor = startDate
  let count = 0

  while (cursor <= endDate && count < maxDays) {
    dates.push(cursor)
    cursor = addDays(cursor, 1)
    count += 1
  }

  return dates
}

function toPaise(amount) {
  const numeric = Number(amount)
  return Number.isFinite(numeric) ? Math.round(numeric * 100) : 0
}

/**
 * Computes exact overview KPIs using integer paise arithmetic from summary sales.
 */
export function computeOverviewMetrics(sales, totalElements) {
  let revenuePaise = 0
  let totalLineItems = 0

  for (const sale of sales) {
    revenuePaise += toPaise(sale.totalAmount)
    totalLineItems += Number(sale.itemCount ?? 0)
  }

  const totalRevenue = revenuePaise / 100
  const sampledCount = sales.length
  const averageSaleValue = sampledCount > 0 ? totalRevenue / sampledCount : 0

  return {
    totalRevenue,
    totalSales: totalElements,
    totalLineItems,
    averageSaleValue,
  }
}

/**
 * Aggregates recorded sales revenue and transaction count by local calendar date.
 * Confirmed zero-sales days are filled ONLY when fillZeros=true (complete dataset).
 */
export function buildDailySeries(sales, startDate, endDate, { fillZeros = false } = {}) {
  const buckets = new Map()

  if (fillZeros && startDate && endDate) {
    for (const date of enumerateDates(startDate, endDate)) {
      buckets.set(date, {
        date,
        label: formatShortDateLabel(date),
        revenuePaise: 0,
        salesCount: 0,
      })
    }
  }

  for (const sale of sales) {
    if (!sale?.saleDate) continue
    const existing = buckets.get(sale.saleDate) || {
      date: sale.saleDate,
      label: formatShortDateLabel(sale.saleDate),
      revenuePaise: 0,
      salesCount: 0,
    }
    existing.revenuePaise += toPaise(sale.totalAmount)
    existing.salesCount += 1
    buckets.set(sale.saleDate, existing)
  }

  return [...buckets.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((bucket) => ({
      date: bucket.date,
      label: bucket.label,
      revenue: bucket.revenuePaise / 100,
      salesCount: bucket.salesCount,
    }))
}

export function getSaleTotal(sale) {
  if (sale?.totalAmount != null) return Number(sale.totalAmount)
  const items = Array.isArray(sale?.items) ? sale.items : []
  const paise = items.reduce((sum, item) => sum + toPaise(item.amount), 0)
  return paise / 100
}
