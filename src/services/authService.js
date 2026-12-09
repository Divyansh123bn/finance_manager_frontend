import { authClient } from './apiClient'

// AuthResponse from the backend: { accessToken, tokenType, expiresIn (seconds), user: { id, name, email, ... } }.
const toSession = (data, now = Date.now()) => ({
  accessToken: data.accessToken,
  expiresAt: now + data.expiresIn * 1000,
  user: { id: data.user.id, name: data.user.name, email: data.user.email },
})

export const login = async (credentials) => toSession((await authClient.post('/auth/login', credentials)).data)

export const register = async (details) => toSession((await authClient.post('/auth/register', details)).data)
