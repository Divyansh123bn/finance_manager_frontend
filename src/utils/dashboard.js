import { appNow } from './finance'
import { addMonths, endOfMonth, format, parseISO, subMonths } from 'date-fns'
import { TRANSACTION_TYPES } from '../models/transaction'
import { calculateAccountBalances, sumBalances } from './accounts'

const MONTH_KEY_FORMAT = 'yyyy-MM'

export const MONTH_OPTION_COUNT = 6
export const CHART_MONTH_COUNT = 6

export const toMonthKey = (date) => format(date, MONTH_KEY_FORMAT)

const parseMonthKey = (monthKey) => parseISO(`${monthKey}-01`)

export function getMonthOptions(now = appNow(), count = MONTH_OPTION_COUNT) {
  return Array.from({ length: count }, (_, index) => {
    const date = subMonths(now, index)
    return { value: toMonthKey(date), label: format(date, 'MMMM yyyy') }
  })
}

export function previousMonthKey(monthKey) {
  return toMonthKey(subMonths(parseMonthKey(monthKey), 1))
}

export function monthTotals(transactions, monthKey) {
  let income = 0
  let expenses = 0
  for (const t of transactions) {
    if (!t.date.startsWith(monthKey)) continue
    if (t.type === TRANSACTION_TYPES.INCOME) income += t.amount
    else expenses += t.amount
  }
  return { income, expenses, savings: income - expenses }
}

// Returns null when there is no previous value to compare against.
export function percentChange(current, previous) {
  if (!previous) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

const monthEndDate = (monthKey) => format(endOfMonth(parseMonthKey(monthKey)), 'yyyy-MM-dd')

// Total balance is the sum of account balances as of the end of the month (see utils/accounts.js).
// Transfers move money between accounts, so they never change the total or the income/expense figures.
export function totalBalanceAtEndOfMonth(accounts, transactions, transfers, monthKey, goalEntries = []) {
  const balances = calculateAccountBalances(accounts, transactions, transfers, { asOf: monthEndDate(monthKey), goalEntries })
  return sumBalances(balances)
}

export function buildSummary(transactions, accounts, transfers, monthKey, goalEntries = []) {
  const current = monthTotals(transactions, monthKey)
  const previous = monthTotals(transactions, previousMonthKey(monthKey))

  const balance = totalBalanceAtEndOfMonth(accounts, transactions, transfers, monthKey, goalEntries)
  const previousBalance = totalBalanceAtEndOfMonth(accounts, transactions, transfers, previousMonthKey(monthKey), goalEntries)

  return {
    balance: { value: balance, change: percentChange(balance, previousBalance) },
    income: { value: current.income, change: percentChange(current.income, previous.income) },
    expenses: { value: current.expenses, change: percentChange(current.expenses, previous.expenses) },
    savings: { value: current.savings, change: percentChange(current.savings, previous.savings) },
  }
}

export function buildMonthlyComparison(transactions, endMonthKey, count = CHART_MONTH_COUNT) {
  const end = parseMonthKey(endMonthKey)
  return Array.from({ length: count }, (_, index) => {
    const date = addMonths(end, index - (count - 1))
    const { income, expenses } = monthTotals(transactions, toMonthKey(date))
    return { month: format(date, 'MMM'), income, expenses }
  })
}

export function buildExpenseBreakdown(transactions, categories, monthKey) {
  const totals = new Map()
  for (const t of transactions) {
    if (t.type !== TRANSACTION_TYPES.EXPENSE || !t.date.startsWith(monthKey)) continue
    totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amount)
  }

  const total = [...totals.values()].reduce((sum, value) => sum + value, 0)
  const items = [...totals.entries()]
    .map(([categoryId, value]) => {
      const category = categories.find((c) => c.id === categoryId)
      return {
        id: categoryId,
        name: category?.name ?? 'Others',
        color: category?.color ?? '#94a3b8',
        value,
        percent: total ? (value / total) * 100 : 0,
      }
    })
    .sort((a, b) => b.value - a.value)

  return { total, items }
}

export function getRecentTransactions(transactions, monthKey, limit = 8) {
  const monthEnd = monthEndDate(monthKey)
  return transactions
    .filter((t) => t.date <= monthEnd)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit)
}
