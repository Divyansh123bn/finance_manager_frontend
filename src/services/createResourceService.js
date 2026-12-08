import { apiClient } from './apiClient'

export const createResourceService = (path) => ({
  list: async () => (await apiClient.get(path)).data,
  get: async (id) => (await apiClient.get(`${path}/${id}`)).data,
  create: async (payload) => (await apiClient.post(path, payload)).data,
  update: async (id, payload) => (await apiClient.put(`${path}/${id}`, payload)).data,
  remove: async (id) => {
    await apiClient.delete(`${path}/${id}`)
  },
})
