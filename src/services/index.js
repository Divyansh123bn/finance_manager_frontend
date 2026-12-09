import { apiClient } from './apiClient'
import { createResourceService } from './createResourceService'

const post = async (url, body = null, config) => (await apiClient.post(url, body, config)).data

export const transferService = createResourceService('/transfers')
export const transactionService = createResourceService('/transactions')
export const categoryService = createResourceService('/categories')
export const accountService = createResourceService('/accounts')
export const budgetService = createResourceService('/budgets')

// Recurring generation belongs to the backend (scheduler plus these calls); the frontend only triggers it.
export const recurringService = {
  ...createResourceService('/recurring'),
  pause: (id) => post(`/recurring/${id}/pause`),
  resume: (id) => post(`/recurring/${id}/resume`),
  process: () => post('/recurring/process'),
}

// POST /bills/{id}/pay is the only payment workflow. dueDate names the cycle being paid, so a double submit
// cannot pay the next cycle.
export const billService = {
  ...createResourceService('/bills'),
  pay: (bill) => post(`/bills/${bill.id}/pay`, null, { params: { dueDate: bill.dueDate } }),
}

export const goalService = {
  ...createResourceService('/goals'),
  setStatus: async (id, status) => (await apiClient.put(`/goals/${id}/status`, { status })).data,
}

// Contributions and withdrawals live under their goal on the backend.
export const contributionService = {
  list: async () => (await apiClient.get('/goals/contributions')).data,
  add: (goalId, payload) => post(`/goals/${goalId}/contributions`, payload),
  update: async (goalId, entryId, payload) => (await apiClient.put(`/goals/${goalId}/contributions/${entryId}`, payload)).data,
  remove: async (goalId, entryId) => {
    await apiClient.delete(`/goals/${goalId}/contributions/${entryId}`)
  },
}

export const settingsService = {
  get: async () => (await apiClient.get('/settings')).data,
  update: async (settings) => (await apiClient.put('/settings', settings)).data,
}

export const dataService = {
  export: async () => (await apiClient.get('/data/export')).data,
  import: (backup) => post('/data/import', backup),
  clear: async () => {
    await apiClient.delete('/data')
  },
}
