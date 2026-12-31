import api from './api'
import { getNormalizedErrorMessage, isAbortError } from '@/lib/errors'

const MAX_ANALYTICS_PAGES = 5
const ANALYTICS_PAGE_SIZE = 100

const getAllSales = async (params = {}, { signal } = {}) => {
  try {
    const response = await api.get('/sales/paginated', { params, signal })
    return response.data
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new Error(getNormalizedErrorMessage(error, 'Unable to load sales. Please try again.'), {
      cause: error,
    })
  }
}

const getSalesByStatus = async (params = {}, { signal } = {}) => {
  try {
    const response = await api.get('/sales', { params, signal })
    return response.data
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new Error(getNormalizedErrorMessage(error, 'Unable to load sales.'), {
      cause: error,
    })
  }
}

const getPendingSales = async (params = {}, { signal } = {}) => {
  try {
    const response = await api.get('/sales/pending', { params, signal })
    return response.data
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new Error(getNormalizedErrorMessage(error, 'Unable to load pending sales.'), {
      cause: error,
    })
  }
}

const getPendingSummary = async ({ signal } = {}) => {
  try {
    const response = await api.get('/sales/pending/summary', { signal })
    return response.data
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new Error(getNormalizedErrorMessage(error, 'Unable to load pending summary.'), {
      cause: error,
    })
  }
}

const getSaleById = async (id, { signal } = {}) => {
  try {
    const response = await api.get(`/sales/${id}`, { signal })
    return response.data
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new Error(getNormalizedErrorMessage(error, 'Unable to load sale details. Please try again.'), {
      cause: error,
    })
  }
}

const initiateSale = async (payload, { idempotencyKey } = {}) => {
  try {
    const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
    const response = await api.post('/sales/initiate', payload, { headers })
    return response.data
  } catch (error) {
    const wrapped = new Error(
      getNormalizedErrorMessage(error, 'Unable to initiate sale. Please try again.'),
      { cause: error },
    )
    wrapped.conflicts = error?.response?.data?.conflicts ?? null
    throw wrapped
  }
}

const confirmSale = async (saleId, payload) => {
  try {
    const response = await api.post(`/sales/${saleId}/confirm`, payload)
    return response.data
  } catch (error) {
    throw new Error(
      getNormalizedErrorMessage(error, 'Unable to confirm payment. Please try again.'),
      { cause: error },
    )
  }
}

const cancelSale = async (saleId) => {
  try {
    const response = await api.post(`/sales/${saleId}/cancel`)
    return response.data
  } catch (error) {
    throw new Error(
      getNormalizedErrorMessage(error, 'Unable to cancel sale. Please try again.'),
      { cause: error },
    )
  }
}

const switchPaymentMethod = async (saleId, payload) => {
  try {
    const response = await api.patch(`/sales/${saleId}/payment-method`, payload)
    return response.data
  } catch (error) {
    throw new Error(
      getNormalizedErrorMessage(error, 'Unable to change payment method.'),
      { cause: error },
    )
  }
}

const getSalesByDate = async (date, params = {}, { signal } = {}) => {
  try {
    const response = await api.get('/sales/date', {
      params: { date, ...params },
      signal,
    })
    return response.data
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new Error(getNormalizedErrorMessage(error, 'Unable to load sales for this date.'), {
      cause: error,
    })
  }
}

const getSalesByProduct = async (productId, { signal } = {}) => {
  try {
    const response = await api.get(`/sales/product/${productId}`, { signal })
    return response.data
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new Error(getNormalizedErrorMessage(error, 'Unable to load sales for this product.'), {
      cause: error,
    })
  }
}

const getSalesByDateRange = async (params = {}, { signal } = {}) => {
  try {
    const response = await api.get('/sales/between', {
      params: { ...params },
      signal,
    })
    return response.data
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new Error(getNormalizedErrorMessage(error, 'Unable to load sales for this date range.'), {
      cause: error,
    })
  }
}

const getRangeSalesSummary = async (
  date1,
  date2,
  { signal, pageSize = ANALYTICS_PAGE_SIZE, maxPages = MAX_ANALYTICS_PAGES } = {},
) => {
  const firstPage = await getSalesByDateRange(
    { date1, date2, page: 0, size: pageSize, sortBy: 'saleDate' },
    { signal },
  )

  const content = Array.isArray(firstPage?.content) ? [...firstPage.content] : []
  const totalElements =
    typeof firstPage?.totalElements === 'number' ? firstPage.totalElements : content.length
  const totalPages =
    typeof firstPage?.totalPages === 'number' ? firstPage.totalPages : content.length > 0 ? 1 : 0

  const pagesToFetch = Math.min(totalPages, maxPages)
  if (pagesToFetch > 1) {
    const rest = await Promise.all(
      Array.from({ length: pagesToFetch - 1 }, (_, index) =>
        getSalesByDateRange(
          { date1, date2, page: index + 1, size: pageSize, sortBy: 'saleDate' },
          { signal },
        ),
      ),
    )

    for (const pageResult of rest) {
      if (Array.isArray(pageResult?.content)) {
        content.push(...pageResult.content)
      }
    }
  }

  return {
    sales: content,
    totalElements,
    isComplete: totalPages <= maxPages,
    cappedAt: pageSize * maxPages,
  }
}

export { isAbortError }

export const salesService = {
  getAllSales,
  getSalesByStatus,
  getPendingSales,
  getPendingSummary,
  getSaleById,
  initiateSale,
  confirmSale,
  cancelSale,
  switchPaymentMethod,
  getSalesByDate,
  getSalesByProduct,
  getSalesByDateRange,
  getRangeSalesSummary,
}
