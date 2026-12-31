import api from './api'
import { getNormalizedErrorMessage, isAbortError } from '@/lib/errors'

export const LOW_STOCK_THRESHOLD = 5
export const OUT_OF_STOCK_MIN = 1

const extractResponseData = (response) => response.data?.content ?? response.data

function normalizeProduct(product) {
  if (!product || typeof product !== 'object') return product
  const availableStock =
    typeof product.availableStock === 'number'
      ? product.availableStock
      : typeof product.stock === 'number'
        ? product.stock
        : 0
  const reservedStock = typeof product.reservedStock === 'number' ? product.reservedStock : 0
  const physicalStock =
    typeof product.physicalStock === 'number'
      ? product.physicalStock
      : availableStock + reservedStock

  return {
    ...product,
    availableStock,
    reservedStock,
    physicalStock,
    stock: availableStock,
  }
}

function normalizePageResponse(data, fallbackSize = 10) {
  const rawContent = Array.isArray(data?.content) ? data.content : Array.isArray(data) ? data : []
  const content = rawContent.map(normalizeProduct)
  const totalElements = typeof data?.totalElements === 'number' ? data.totalElements : content.length
  const size = typeof data?.size === 'number' && data.size > 0 ? data.size : fallbackSize
  const number = typeof data?.number === 'number' && data.number >= 0 ? data.number : 0
  const totalPages =
    typeof data?.totalPages === 'number'
      ? Math.max(1, data.totalPages)
      : Math.max(1, Math.ceil(totalElements / size))

  return {
    content,
    totalElements,
    totalPages,
    number,
    size,
    first: Boolean(data?.first ?? number === 0),
    last: Boolean(data?.last ?? number >= totalPages - 1),
  }
}

export { isAbortError, normalizeProduct }

export const productService = {
  getProductsPage: async (params = {}, { signal } = {}) => {
    try {
      const response = await api.get('/product/all/paginated', { params, signal })
      return normalizePageResponse(response.data, params.size)
    } catch (error) {
      if (isAbortError(error)) throw error
      throw new Error(getNormalizedErrorMessage(error, 'Unable to load products. Please try again.'), {
        cause: error,
      })
    }
  },

  searchProductsPage: async (name, params = {}, { signal } = {}) => {
    try {
      const response = await api.get('/product/search', {
        params: { name, ...params },
        signal,
      })
      return normalizePageResponse(response.data, params.size)
    } catch (error) {
      if (isAbortError(error)) throw error
      throw new Error(getNormalizedErrorMessage(error, 'Unable to search products. Please try again.'), {
        cause: error,
      })
    }
  },

  getLowStockProductsPage: async (threshold = LOW_STOCK_THRESHOLD, params = {}, { signal } = {}) => {
    try {
      const response = await api.get('/product/all/minstock', {
        params: { min: threshold, ...params },
        signal,
      })
      return normalizePageResponse(response.data, params.size)
    } catch (error) {
      if (isAbortError(error)) throw error
      throw new Error(
        getNormalizedErrorMessage(error, 'Unable to load low-stock products. Please try again.'),
        { cause: error },
      )
    }
  },

  getOutOfStockProductsPage: async (params = {}, { signal } = {}) => {
    try {
      const response = await api.get('/product/all/out-of-stock', { params, signal })
      return normalizePageResponse(response.data, params.size)
    } catch (error) {
      if (isAbortError(error)) throw error
      throw new Error(
        getNormalizedErrorMessage(error, 'Unable to load out-of-stock products.'),
        { cause: error },
      )
    }
  },

  getFullyReservedProductsPage: async (params = {}, { signal } = {}) => {
    try {
      const response = await api.get('/product/all/fully-reserved', { params, signal })
      return normalizePageResponse(response.data, params.size)
    } catch (error) {
      if (isAbortError(error)) throw error
      throw new Error(
        getNormalizedErrorMessage(error, 'Unable to load fully reserved products.'),
        { cause: error },
      )
    }
  },

  getProductsByCategoryPage: async (category, params = {}, { signal } = {}) => {
    try {
      const response = await api.get('/product/category', {
        params: { category, ...params },
        signal,
      })
      return normalizePageResponse(response.data, params.size)
    } catch (error) {
      if (isAbortError(error)) throw error
      throw new Error(
        getNormalizedErrorMessage(error, 'Unable to load products for this category. Please try again.'),
        { cause: error },
      )
    }
  },

  getInventorySummary: async ({ signal } = {}) => {
    try {
      const response = await api.get('/product/summary', {
        params: { lowThreshold: LOW_STOCK_THRESHOLD },
        signal,
      })
      const data = response.data || {}
      return {
        total: typeof data.total === 'number' ? data.total : null,
        lowStock: typeof data.lowStock === 'number' ? data.lowStock : null,
        outOfStock: typeof data.outOfStock === 'number' ? data.outOfStock : null,
        fullyReserved: typeof data.fullyReserved === 'number' ? data.fullyReserved : null,
      }
    } catch (error) {
      if (isAbortError(error)) throw error
      return { total: null, lowStock: null, outOfStock: null, fullyReserved: null }
    }
  },

  getProductReservations: async (productId, { signal } = {}) => {
    try {
      const response = await api.get(`/product/${productId}/reservations`, { signal })
      return Array.isArray(response.data) ? response.data : []
    } catch (error) {
      if (isAbortError(error)) throw error
      throw new Error(
        getNormalizedErrorMessage(error, 'Unable to load reservations for this product.'),
        { cause: error },
      )
    }
  },

  getAllProducts: async (params = {}) => {
    try {
      const response = await api.get('/product/all/paginated', { params })
      const data = extractResponseData(response)
      return Array.isArray(data) ? data.map(normalizeProduct) : data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to load inventory.'), {
        cause: error,
      })
    }
  },

  getProductById: async (id) => {
    try {
      const response = await api.get(`/product/${id}`)
      return normalizeProduct(response.data)
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to load product details.'), {
        cause: error,
      })
    }
  },

  createProduct: async (productData) => {
    try {
      const response = await api.post('/product/add', productData)
      return normalizeProduct(response.data)
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to add product. Please try again.'), {
        cause: error,
      })
    }
  },

  updateProduct: async (productId, productData) => {
    try {
      const response = await api.put(`/product/upsert/${productId}`, productData)
      return normalizeProduct(response.data)
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to update product. Please try again.'), {
        cause: error,
      })
    }
  },

  deleteProduct: async (id) => {
    try {
      const response = await api.delete(`/product/${id}`)
      return response.data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to delete product. Please try again.'), {
        cause: error,
      })
    }
  },

  searchProducts: async (name, params = {}) => {
    try {
      const response = await api.get('/product/search', {
        params: { name, ...params },
      })
      const data = extractResponseData(response)
      return Array.isArray(data) ? data.map(normalizeProduct) : data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to search products.'), {
        cause: error,
      })
    }
  },

  getLowStockProducts: async (threshold = LOW_STOCK_THRESHOLD, params = {}) => {
    try {
      const response = await api.get('/product/all/minstock', {
        params: { min: threshold, ...params },
      })
      const data = extractResponseData(response)
      return Array.isArray(data) ? data.map(normalizeProduct) : data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to load low-stock products.'), {
        cause: error,
      })
    }
  },

  getProductsByCategory: async (category, params = {}) => {
    try {
      const response = await api.get('/product/category', {
        params: { category, ...params },
      })
      const data = extractResponseData(response)
      return Array.isArray(data) ? data.map(normalizeProduct) : data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to load products by category.'), {
        cause: error,
      })
    }
  },
}
