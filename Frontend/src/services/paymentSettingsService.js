import api from './api'
import { getNormalizedErrorMessage, isAbortError } from '@/lib/errors'

export const paymentSettingsService = {
  getSettings: async ({ signal } = {}) => {
    try {
      const response = await api.get('/payment-settings', { signal })
      return response.data
    } catch (error) {
      if (isAbortError(error)) throw error
      throw new Error(getNormalizedErrorMessage(error, 'Unable to load payment settings.'), {
        cause: error,
      })
    }
  },

  updateSettings: async (payload) => {
    try {
      const response = await api.put('/payment-settings', payload)
      return response.data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to save payment settings.'), {
        cause: error,
      })
    }
  },
}
