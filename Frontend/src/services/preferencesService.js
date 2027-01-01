import api from './api'
import { getNormalizedErrorMessage } from '@/lib/errors'

export const preferencesService = {
  updateDemoPreference: async (showDemoOnLogin) => {
    try {
      const response = await api.patch('/api/users/preferences/demo', {
        showDemoOnLogin: Boolean(showDemoOnLogin),
      })
      return response.data
    } catch (error) {
      throw new Error(
        getNormalizedErrorMessage(error, 'Unable to update demo preference. Please try again.'),
        { cause: error },
      )
    }
  },
}
