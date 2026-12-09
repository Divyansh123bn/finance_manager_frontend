import { contributionService, goalService } from './index'

/**
 * Goal actions. The backend owns the rules (saved amount never below zero, accounts never overdrawn, only active
 * goals take contributions, completion at the target, starting balance) and answers 400/409 with a readable
 * message, which the forms show. Saved amounts and account balances are derived from the entries.
 */

// The backend creates the starting balance itself (one entry, key "initial:<goalId>"); never create one here.
export const createGoal = (payload, initialAmount = 0) => goalService.create({ ...payload, currentAmount: initialAmount })

export const updateGoal = (goalId, payload) => goalService.update(goalId, payload)

export const removeGoal = (goalId) => goalService.remove(goalId)

export const setGoalStatus = (goalId, status) => goalService.setStatus(goalId, status)

const isAlreadyRecorded = (error) =>
  error?.response?.status === 409 && /already recorded/i.test(error.response.data?.message ?? '')

/**
 * Adds (no existing entry) or edits one contribution/withdrawal. payload: { type, amount, date, accountId, notes }.
 * requestId makes a repeated submit of the same form a no-op.
 */
export async function saveEntry(goalId, payload, { existing = null, requestId } = {}) {
  if (existing) return contributionService.update(goalId, existing.id, payload)
  try {
    return await contributionService.add(goalId, { ...payload, requestId })
  } catch (error) {
    if (!isAlreadyRecorded(error)) throw error // otherwise an earlier identical request already stored it
    return null
  }
}

export const removeEntry = (goalId, entryId) => contributionService.remove(goalId, entryId)
