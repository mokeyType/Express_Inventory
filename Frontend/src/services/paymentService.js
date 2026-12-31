import api from './api'
import { getNormalizedErrorMessage, isAbortError } from '@/lib/errors'

export const paymentService = {
  getPayments: async (params = {}, { signal } = {}) => {
    try {
      const cleaned = {}
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && String(value).trim() !== '') {
          cleaned[key] = value
        }
      })
      const response = await api.get('/payments', { params: cleaned, signal })
      return response.data
    } catch (error) {
      if (isAbortError(error)) throw error
      throw new Error(getNormalizedErrorMessage(error, 'Unable to load payment history.'), {
        cause: error,
      })
    }
  },
}
