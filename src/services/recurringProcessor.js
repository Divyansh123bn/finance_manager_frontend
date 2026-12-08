import { TRANSACTION_STATUS, TRANSACTION_TYPES } from '../models/transaction'
import { computeSchedule, getDueOccurrences, RECURRING_STATUS, recurringOccurrenceKey } from '../utils/recurrence'
import { todayISO } from '../utils/finance'
import { accountService, recurringService, transactionService } from './index'

export const isDuplicateError = (error) => error?.response?.status === 409

const toTransaction = (r, date, sourceKey) => ({
  title: r.title,
  amount: r.amount,
  type: TRANSACTION_TYPES[r.type],
  categoryId: r.categoryId,
  accountId: r.accountId,
  date,
  description: r.description ?? '',
  status: TRANSACTION_STATUS.COMPLETED,
  sourceKey,
})

/**
 * Creates a transaction for every recurring occurrence that is due (on or before today).
 *
 * Exactly-once guarantee: each occurrence has a deterministic key "recurring:<id>:<date>" stored on the
 * transaction. An occurrence is skipped if a transaction with its key already exists, and the data layer
 * also rejects a second transaction with the same key (409), which is treated as "already generated".
 * The recurring item's schedule is advanced only after its occurrences are handled, so a failed or
 * repeated run can never create duplicates.
 */
async function run(today) {
  const [recurringList, transactions, accounts] = await Promise.all([
    recurringService.list(),
    transactionService.list(),
    accountService.list(),
  ])
  const generatedKeys = new Set(transactions.map((t) => t.sourceKey).filter(Boolean))
  const activeAccountIds = new Set(accounts.filter((a) => a.isActive).map((a) => a.id))
  let created = 0

  for (const recurring of recurringList) {
    if (recurring.status !== RECURRING_STATUS.ACTIVE || !activeAccountIds.has(recurring.accountId)) continue

    const { dates } = getDueOccurrences(recurring, today)
    if (dates.length === 0) continue

    for (const date of dates) {
      const key = recurringOccurrenceKey(recurring.id, date)
      if (generatedKeys.has(key)) continue
      try {
        await transactionService.create(toTransaction(recurring, date, key))
        created += 1
      } catch (error) {
        if (!isDuplicateError(error)) throw error
      }
      generatedKeys.add(key)
    }

    const lastGeneratedDate = dates.at(-1)
    await recurringService.update(recurring.id, { lastGeneratedDate, ...computeSchedule(recurring, lastGeneratedDate) })
  }
  return { created }
}

let inFlight = null

// Concurrent callers (e.g. React StrictMode's double effect) share one run.
export function processDueRecurring({ today = todayISO() } = {}) {
  inFlight ??= run(today).finally(() => {
    inFlight = null
  })
  return inFlight
}

// For user actions: waits for a run that may have started before the change, then runs again.
export async function processAfterChange(options) {
  if (inFlight) await inFlight.catch(() => {})
  return processDueRecurring(options)
}
