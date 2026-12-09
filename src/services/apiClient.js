import axios from 'axios'
import { endSession, getAccessToken } from '../auth/authStore'

const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api'
const headers = { 'Content-Type': 'application/json' }

// Sign-in and registration: never carries a token, and a 401 here just means "wrong email or password".
export const authClient = axios.create({ baseURL, headers })

// The Spring Boot API. Every request carries the signed-in user's JWT.
export const apiClient = axios.create({ baseURL, headers })

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

// A 401 on an authenticated request means the token is expired or invalid: sign out once. Only the token that was
// actually sent is ended, so late responses from an older session cannot sign out a newer one, and requests made
// after sign-out (no token) are ignored, which keeps this from looping.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const sent = error.config?.headers?.get?.('Authorization') ?? error.config?.headers?.Authorization
      if (sent && sent === `Bearer ${getAccessToken()}`) endSession('expired')
    }
    return Promise.reject(error)
  },
)

// A 400 "Validation failed" carries the field messages in data; show the first few so the user knows what to fix.
const validationDetail = (data) =>
  data && typeof data === 'object' ? Object.values(data).filter((v) => typeof v === 'string').slice(0, 3).join('. ') : ''

export const getErrorMessage = (error) => {
  const body = error?.response?.data
  if (body?.message) {
    const detail = validationDetail(body.data)
    return detail ? `${body.message}: ${detail}` : body.message
  }
  if (error?.request && !error?.response) return 'Cannot reach the server. Check your connection and try again.'
  return error?.message ?? 'Something went wrong'
}
