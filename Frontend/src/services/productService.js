import api from './api'
import { getNormalizedErrorMessage, isAbortError } from '@/lib/errors'

export const LOW_STOCK_THRESHOLD = 5
export const OUT_OF_STOCK_MIN = 1

const extractResponseData = (response) => response.data?.content ?? response.data

function normalizePageResponse(data, fallbackSize = 10) {
  const content = Array.isArray(data?.content) ? data.content : Array.isArray(data) ? data : []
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

export { isAbortError }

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
    const [totalResult, lowStockResult, outOfStockResult] = await Promise.allSettled([
      api.get('/product/all/paginated', { params: { page: 0, size: 1, sortBy: 'productId' }, signal }),
      api.get('/product/all/minstock', {
        params: { min: LOW_STOCK_THRESHOLD, page: 0, size: 1, sortBy: 'productId' },
        signal,
      }),
      api.get('/product/all/minstock', {
        params: { min: OUT_OF_STOCK_MIN, page: 0, size: 1, sortBy: 'productId' },
        signal,
      }),
    ])

    const getCount = (result) =>
      result.status === 'fulfilled' && typeof result.value?.data?.totalElements === 'number'
        ? result.value.data.totalElements
        : null

    return {
      total: getCount(totalResult),
      lowStock: getCount(lowStockResult),
      outOfStock: getCount(outOfStockResult),
    }
  },

  getAllProducts: async (params = {}) => {
    try {
      const response = await api.get('/product/all/paginated', { params })
      return extractResponseData(response)
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to load inventory.'), {
        cause: error,
      })
    }
  },

  getProductById: async (id) => {
    try {
      const response = await api.get(`/product/${id}`)
      return response.data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to load product details.'), {
        cause: error,
      })
    }
  },

  createProduct: async (productData) => {
    try {
      const response = await api.post('/product/add', productData)
      return response.data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to add product. Please try again.'), {
        cause: error,
      })
    }
  },

  updateProduct: async (productId, productData) => {
    try {
      const response = await api.put(`/product/upsert/${productId}`, productData)
      return response.data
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
      return extractResponseData(response)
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
      return extractResponseData(response)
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
      return extractResponseData(response)
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to load products by category.'), {
        cause: error,
      })
    }
  },
}
