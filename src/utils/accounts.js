import { CONTRIBUTION_TYPES } from '../models/goal'
import { TRANSACTION_TYPES } from '../models/transaction'

const round = (value) => Math.round(value * 100) / 100
const inScope = (date, asOf) => !asOf || date <= asOf

export const DISTRIBUTION_COLORS = ['#10b981', '#6366f1', '#0ea5e9', '#f59e0b', '#a855f7', '#ec4899', '#64748b']

/**
 * Single source of truth for account balances:
 *   balance = opening balance + income - expenses + transfers in - transfers out
 * `asOf` (yyyy-MM-dd, inclusive) limits the calculation to records up to that date.
 * Returns Map<accountId, { openingBalance, income, expenses, transfersIn, transfersOut, balance }>.
 */
export function calculateAccountBalances(accounts, transactions, transfers = [], { asOf, goalEntries = [] } = {}) {
  const balances = new Map(
    accounts.map((a) => [
      a.id,
      { openingBalance: a.openingBalance, income: 0, expenses: 0, transfersIn: 0, transfersOut: 0, goalOut: 0, goalIn: 0, balance: 0 },
    ]),
  )

  for (const t of transactions) {
    const entry = balances.get(t.accountId)
    if (!entry || !inScope(t.date, asOf)) continue
    if (t.type === TRANSACTION_TYPES.INCOME) entry.income += t.amount
    else entry.expenses += t.amount
  }

  for (const transfer of transfers) {
    if (!inScope(transfer.date, asOf)) continue
    const from = balances.get(transfer.fromAccountId)
    const to = balances.get(transfer.toAccountId)
    if (from) from.transfersOut += transfer.amount
    if (to) to.transfersIn += transfer.amount
  }

  // Savings goal money: contributions leave the account, withdrawals return to it. Not income or expenses.
  for (const e of goalEntries) {
    const entry = e.accountId ? balances.get(e.accountId) : null
    if (!entry || !inScope(e.date, asOf)) continue
    if (e.type === CONTRIBUTION_TYPES.CONTRIBUTION) entry.goalOut += e.amount
    else entry.goalIn += e.amount
  }

  for (const entry of balances.values()) {
    entry.balance = round(
      entry.openingBalance + entry.income - entry.expenses + entry.transfersIn - entry.transfersOut - entry.goalOut + entry.goalIn,
    )
  }
  return balances
}

// Archived accounts are included: the money still exists and their history still counts.
export const sumBalances = (balances) => round([...balances.values()].reduce((sum, e) => sum + e.balance, 0))

export function getAccountUsage(accountId, transactions, transfers) {
  const transactionCount = transactions.filter((t) => t.accountId === accountId).length
  const transferCount = transfers.filter((t) => t.fromAccountId === accountId || t.toAccountId === accountId).length
  return { transactionCount, transferCount, inUse: transactionCount + transferCount > 0 }
}

// Pie charts cannot show negative slices, so only positive balances of active accounts are included.
export function getBalanceDistribution(accounts, balances) {
  const positive = accounts
    .filter((a) => a.isActive)
    .map((a) => ({ id: a.id, name: a.name, value: balances.get(a.id)?.balance ?? 0 }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value)

  const total = round(positive.reduce((sum, item) => sum + item.value, 0))
  const items = positive.map((item, index) => ({
    ...item,
    color: DISTRIBUTION_COLORS[index % DISTRIBUTION_COLORS.length],
    percent: total ? (item.value / total) * 100 : 0,
  }))
  return { total, items }
}

// Transactions and transfers touching one account, newest first, with signed amounts.
export function getAccountActivity(accountId, transactions, transfers, accountById, limit = 8) {
  const fromTransactions = transactions
    .filter((t) => t.accountId === accountId)
    .map((t) => ({
      id: t.id,
      kind: 'transaction',
      title: t.title,
      date: t.date,
      amount: t.type === TRANSACTION_TYPES.INCOME ? t.amount : -t.amount,
    }))

  const fromTransfers = transfers
    .filter((t) => t.fromAccountId === accountId || t.toAccountId === accountId)
    .map((t) => {
      const outgoing = t.fromAccountId === accountId
      const other = accountById.get(outgoing ? t.toAccountId : t.fromAccountId)?.name ?? 'Unknown account'
      return {
        id: t.id,
        kind: 'transfer',
        title: outgoing ? `Transfer to ${other}` : `Transfer from ${other}`,
        date: t.date,
        amount: outgoing ? -t.amount : t.amount,
      }
    })

  return [...fromTransactions, ...fromTransfers].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit)
}
