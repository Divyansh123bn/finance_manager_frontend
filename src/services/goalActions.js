import { CONTRIBUTION_TYPES, GOAL_STATUS } from '../models/goal'
import { entriesForGoal, getAccountEffectError, getLedgerError, getSavedAmount } from '../utils/goals'
import { todayISO } from '../utils/finance'
import { accountService, contributionService, goalService, transactionService, transferService } from './index'
import { isDuplicateError } from './recurringProcessor'

/**
 * Goal business rules, validated against freshly loaded data right before writing:
 *  - a goal's running saved amount never goes below zero (so withdrawals can't exceed what was saved,
 *    and editing/deleting an entry can't leave later withdrawals uncovered);
 *  - a linked account is never overdrawn by a contribution (or by removing a withdrawal);
 *  - writes carry a requestId, so a retried or double-submitted request is recorded once.
 * Saved amounts and account balances are always derived from the entries, never stored.
 */

async function loadContext() {
  const [goals, entries, accounts, transactions, transfers] = await Promise.all([
    goalService.list(),
    contributionService.list(),
    accountService.list(),
    transactionService.list(),
    transferService.list(),
  ])
  return { goals, entries, accounts, transactions, transfers }
}

function assertValidChange(ctx, goalId, entriesAfter) {
  const ledgerError = getLedgerError(entriesForGoal(entriesAfter, goalId))
  if (ledgerError) throw new Error(ledgerError)
  const accountError = getAccountEffectError(ctx.accounts, ctx.transactions, ctx.transfers, ctx.entries, entriesAfter)
  if (accountError) throw new Error(accountError)
}

async function completeIfTargetReached(goalId, today) {
  const [goal, entries] = await Promise.all([goalService.get(goalId), contributionService.list()])
  if (goal.status === GOAL_STATUS.ACTIVE && getSavedAmount(entriesForGoal(entries, goalId)) >= goal.targetAmount) {
    await goalService.update(goalId, { status: GOAL_STATUS.COMPLETED, completedDate: today })
  }
}

export async function createGoal(payload, initialAmount = 0, { today = todayISO() } = {}) {
  const goal = await goalService.create({ ...payload, status: GOAL_STATUS.ACTIVE, completedDate: null })
  if (initialAmount > 0) {
    await contributionService.create({
      goalId: goal.id, type: CONTRIBUTION_TYPES.CONTRIBUTION, amount: initialAmount, date: today,
      accountId: null, notes: 'Starting balance', requestId: `initial:${goal.id}`,
    })
    await completeIfTargetReached(goal.id, today)
  }
  return goal
}

export async function updateGoal(goalId, payload, { today = todayISO() } = {}) {
  await goalService.update(goalId, payload)
  await completeIfTargetReached(goalId, today)
}

export async function removeGoal(goalId) {
  const ctx = await loadContext()
  assertValidChange(ctx, goalId, ctx.entries.filter((e) => e.goalId !== goalId))
  for (const entry of entriesForGoal(ctx.entries, goalId)) await contributionService.remove(entry.id)
  await goalService.remove(goalId)
}

export async function setGoalStatus(goalId, status, { today = todayISO() } = {}) {
  const goal = await goalService.get(goalId)
  const allowed = {
    [GOAL_STATUS.PAUSED]: [GOAL_STATUS.ACTIVE],
    [GOAL_STATUS.COMPLETED]: [GOAL_STATUS.ACTIVE, GOAL_STATUS.PAUSED],
    [GOAL_STATUS.ACTIVE]: [GOAL_STATUS.PAUSED, GOAL_STATUS.COMPLETED],
  }
  if (!allowed[status]?.includes(goal.status)) throw new Error(`A ${goal.status.toLowerCase()} goal cannot be set to ${status.toLowerCase()}`)
  await goalService.update(goalId, { status, completedDate: status === GOAL_STATUS.COMPLETED ? today : null })
}

/**
 * Adds (no existing entry) or edits one contribution/withdrawal. payload: { type, amount, date, accountId, notes }.
 * requestId makes a repeated submit of the same form a no-op.
 */
export async function saveEntry(goalId, payload, { existing = null, requestId, today = todayISO() } = {}) {
  const ctx = await loadContext()
  const goal = ctx.goals.find((g) => g.id === goalId)
  if (!goal) throw new Error('Goal not found')

  if (!(payload.amount > 0)) throw new Error('Amount must be greater than zero')
  if (payload.accountId) {
    const account = ctx.accounts.find((a) => a.id === payload.accountId)
    if (!account?.isActive) throw new Error('Select an active account')
  }
  if (!existing && payload.type === CONTRIBUTION_TYPES.CONTRIBUTION && goal.status !== GOAL_STATUS.ACTIVE) {
    throw new Error(`Only active goals can receive contributions. ${goal.status === GOAL_STATUS.PAUSED ? 'Resume' : 'Reopen'} the goal first.`)
  }

  const now = new Date().toISOString()
  const entriesAfter = existing
    ? ctx.entries.map((e) => (e.id === existing.id ? { ...e, ...payload, goalId } : e))
    : [...ctx.entries, { ...payload, id: 'pending', goalId, createdAt: now }]
  assertValidChange(ctx, goalId, entriesAfter)

  if (existing) {
    await contributionService.update(existing.id, { ...payload, goalId })
  } else {
    try {
      await contributionService.create({ ...payload, goalId, requestId })
    } catch (error) {
      if (!isDuplicateError(error)) throw error // already recorded by an earlier identical request
    }
  }
  await completeIfTargetReached(goalId, today)
}

export async function removeEntry(entryId) {
  const ctx = await loadContext()
  const entry = ctx.entries.find((e) => e.id === entryId)
  if (!entry) throw new Error('Entry not found')
  assertValidChange(ctx, entry.goalId, ctx.entries.filter((e) => e.id !== entryId))
  await contributionService.remove(entryId)
}
