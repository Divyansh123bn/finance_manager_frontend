import axios from 'axios'
import { mockAdapter } from '../mock/mockAdapter'

const useMock = import.meta.env.VITE_USE_MOCK_API !== 'false'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  headers: { 'Content-Type': 'application/json' },
  ...(useMock && { adapter: mockAdapter }),
})

export const getErrorMessage = (error) =>
  error?.response?.data?.message ?? error?.message ?? 'Something went wrong'
