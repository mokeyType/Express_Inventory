/**
 * Shared frontend error-normalization utilities.
 * Converts Axios/network/backend errors into concise, safe, user-facing messages
 * without exposing stack traces, SQL errors, tokens, or backend URLs.
 */

export function isAbortError(error) {
  return (
    error?.code === 'ERR_CANCELED' ||
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError'
  )
}

export function isUncertainOutcome(error) {
  const response = error?.response ?? error?.cause?.response
  if (!response) return true
  return response.status >= 500
}

export function getRetryAfterSeconds(error) {
  const response = error?.response ?? error?.cause?.response
  if (!response) return 0

  const bodyVal = Number(response.data?.retryAfterSeconds)
  if (Number.isFinite(bodyVal) && bodyVal > 0) {
    return Math.ceil(bodyVal)
  }

  const headerVal = Number(response.headers?.['retry-after'])
  if (Number.isFinite(headerVal) && headerVal > 0) {
    return Math.ceil(headerVal)
  }

  return 0
}

export function getNormalizedErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback

  const response = error?.response ?? error?.cause?.response

  if (!response) {
    if (error?.code === 'ECONNABORTED' || /timeout/i.test(error?.message || '')) {
      return 'The request timed out. Please try again.'
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return "You're offline. Check your connection and try again."
    }
    return 'Unable to reach the server. Please check your connection and try again.'
  }

  const status = response.status
  const serverMessage =
    typeof response.data?.message === 'string' && response.data.message.trim()
      ? response.data.message.trim()
      : typeof response.data?.error === 'string' && response.data.error.trim()
        ? response.data.error.trim()
        : ''

  if (status === 503 && serverMessage) {
    return serverMessage
  }

  if (status >= 500) {
    return 'The server encountered an error. Please try again in a moment.'
  }

  if (status === 429) {
    const retryAfter = getRetryAfterSeconds(error)
    if (retryAfter > 0) {
      return `Too many requests. Please wait ${retryAfter} second${retryAfter === 1 ? '' : 's'} before trying again.`
    }
    return 'Too many requests. Please wait a moment and try again.'
  }

  if (status === 401) {
    return serverMessage || 'Your session has expired. Please sign in again to continue.'
  }

  if (status === 403) {
    return serverMessage || 'You do not have permission to perform this action.'
  }

  if (status === 404) {
    return serverMessage || 'The requested item could not be found.'
  }

  if (status === 409) {
    return serverMessage || 'This action conflicts with existing data.'
  }

  if (status === 400) {
    return serverMessage || fallback
  }

  return serverMessage || fallback
}
