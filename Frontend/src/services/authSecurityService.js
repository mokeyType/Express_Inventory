import api from './api'
import { getNormalizedErrorMessage, isAbortError } from '@/lib/errors'

export const authSecurityService = {
  getSecurityStatus: async ({ signal } = {}) => {
    try {
      const response = await api.get('/auth/security', { signal })
      return response.data
    } catch (error) {
      if (isAbortError(error)) throw error
      throw new Error(getNormalizedErrorMessage(error, 'Unable to load security settings.'), {
        cause: error,
      })
    }
  },

  setPassword: async ({ newPassword, confirmPassword }) => {
    try {
      const response = await api.post('/auth/set-password', {
        newPassword,
        confirmPassword,
      })
      return response.data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to create password.'), {
        cause: error,
      })
    }
  },

  changePassword: async ({ currentPassword, newPassword, confirmPassword }) => {
    try {
      const response = await api.put('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword,
      })
      return response.data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to update password.'), {
        cause: error,
      })
    }
  },
}
