import { appNow } from '../utils/finance'
import { endOfMonth, format } from 'date-fns'

export const BUDGET_PERIODS = { MONTHLY: 'MONTHLY', YEARLY: 'YEARLY' }
export const BUDGET_PERIOD_LABELS = { MONTHLY: 'Monthly', YEARLY: 'Yearly' }

export const DEFAULT_ALERT_THRESHOLD = 75
export const BUDGET_NAME_MAX_LENGTH = 60
export const MIN_YEAR = 2000
export const MAX_YEAR = 2100

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/**
 * Budget shape:
 * { id, name, categoryId, amount, period, month (1-12, null for YEARLY), year,
 *   startDate, endDate (yyyy-MM-dd, derived from period/month/year), alertThreshold (1-100),
 *   createdAt, updatedAt }
 * Spending is never stored on a budget; it is calculated from transactions (utils/budgets.js).
 */

const DATE_FORMAT = 'yyyy-MM-dd'

export function getBudgetRange(period, month, year) {
  if (period === BUDGET_PERIODS.YEARLY) {
    return { startDate: `${year}-01-01`, endDate: `${year}-12-31` }
  }
  const start = new Date(year, month - 1, 1)
  return { startDate: format(start, DATE_FORMAT), endDate: format(endOfMonth(start), DATE_FORMAT) }
}

// Two budgets compete for the same slot when category, period and month/year all match.
export const isSameBudgetSlot = (a, b) =>
  a.categoryId === b.categoryId &&
  a.period === b.period &&
  a.year === b.year &&
  (a.period === BUDGET_PERIODS.YEARLY || a.month === b.month)

export function getYearOptions(selectedYear, now = appNow()) {
  const current = now.getFullYear()
  const years = new Set([selectedYear, ...Array.from({ length: 5 }, (_, i) => current - 2 + i)])
  return [...years].filter(Number.isFinite).sort((a, b) => a - b)
}

export const getEmptyBudgetValues = ({ period, month, year }) => ({
  name: '',
  categoryId: '',
  amount: '',
  period,
  month: String(month),
  year: String(year),
  alertThreshold: String(DEFAULT_ALERT_THRESHOLD),
})

export const toBudgetFormValues = (budget) => ({
  name: budget.name,
  categoryId: budget.categoryId,
  amount: String(budget.amount),
  period: budget.period,
  month: String(budget.month ?? appNow().getMonth() + 1),
  year: String(budget.year),
  alertThreshold: String(budget.alertThreshold),
})

export function toBudgetPayload(values) {
  const month = values.period === BUDGET_PERIODS.MONTHLY ? Number(values.month) : null
  const year = Number(values.year)
  return {
    name: values.name.trim(),
    categoryId: values.categoryId,
    amount: Number(values.amount),
    period: values.period,
    month,
    year,
    ...getBudgetRange(values.period, month, year),
    alertThreshold: Number(values.alertThreshold),
  }
}

export function validateBudget(values, existingBudgets, categories, editingId = null) {
  const errors = {}
  const name = values.name.trim()
  const amount = Number(values.amount)
  const year = Number(values.year)
  const month = Number(values.month)
  const threshold = Number(values.alertThreshold)
  const isMonthly = values.period === BUDGET_PERIODS.MONTHLY

  if (!name) errors.name = 'Budget name is required'
  else if (name.length > BUDGET_NAME_MAX_LENGTH) {
    errors.name = `Name must be ${BUDGET_NAME_MAX_LENGTH} characters or fewer`
  }

  const category = categories.find((c) => c.id === values.categoryId)
  if (!values.categoryId) errors.categoryId = 'Select a category'
  else if (!category || category.type !== 'EXPENSE') errors.categoryId = 'Select an expense category'

  if (values.amount === '' || !Number.isFinite(amount)) errors.amount = 'Budget amount is required'
  else if (amount <= 0) errors.amount = 'Budget amount must be greater than zero'

  if (!Object.hasOwn(BUDGET_PERIODS, values.period)) errors.period = 'Select a budget period'

  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) errors.year = 'Select a valid year'
  if (isMonthly && (!Number.isInteger(month) || month < 1 || month > 12)) errors.month = 'Select a month'

  if (values.alertThreshold === '' || !Number.isInteger(threshold) || threshold < 1 || threshold > 100) {
    errors.alertThreshold = 'Enter a whole number between 1 and 100'
  }

  if (!errors.categoryId && !errors.period && !errors.year && !errors.month) {
    const candidate = { categoryId: values.categoryId, period: values.period, year, month: isMonthly ? month : null }
    if (existingBudgets.some((b) => b.id !== editingId && isSameBudgetSlot(b, candidate))) {
      errors.categoryId = 'A budget for this category and period already exists'
    }
  }
  return errors
}
