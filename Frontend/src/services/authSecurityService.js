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

  sendPasswordOtp: async () => {
    try {
      const response = await api.post('/auth/password/otp/send')
      return response.data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to send verification code.'), {
        cause: error,
      })
    }
  },

  verifyPasswordOtp: async ({ challengeId, otp }) => {
    try {
      const response = await api.post('/auth/password/otp/verify', { challengeId, otp })
      return response.data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to verify code.'), {
        cause: error,
      })
    }
  },

  setPassword: async ({ newPassword, confirmPassword, verificationToken }) => {
    try {
      const response = await api.post('/auth/set-password', {
        newPassword,
        confirmPassword,
        verificationToken,
      })
      return response.data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to create password.'), {
        cause: error,
      })
    }
  },

  changePassword: async ({ currentPassword, newPassword, confirmPassword, verificationToken }) => {
    try {
      const response = await api.put('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword,
        verificationToken,
      })
      return response.data
    } catch (error) {
      throw new Error(getNormalizedErrorMessage(error, 'Unable to update password.'), {
        cause: error,
      })
    }
  },
}
