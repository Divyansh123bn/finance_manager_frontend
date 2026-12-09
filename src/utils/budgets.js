import { BUDGET_PERIODS, DEFAULT_ALERT_THRESHOLD } from '../models/budget'
import { TRANSACTION_TYPES } from '../models/transaction'
import { formatCurrency } from './finance'

export const BUDGET_STATUS = { NORMAL: 'NORMAL', WARNING: 'WARNING', EXCEEDED: 'EXCEEDED' }

// Matches the tone vocabulary of Badge and ProgressBar.
export const BUDGET_STATUS_TONE = { NORMAL: 'success', WARNING: 'warning', EXCEEDED: 'danger' }

const round = (value) => Math.round(value * 100) / 100

// Same rule as the backend: decided on exact amounts (in cents), not on a floating-point percentage, so
// spending exactly the threshold share warns and 99.996% is not reported as exceeded.
const cents = (value) => Math.round(value * 100)
export function getBudgetStatusForAmounts(spent, amount, threshold = DEFAULT_ALERT_THRESHOLD) {
  if (cents(spent) >= cents(amount)) return BUDGET_STATUS.EXCEEDED
  return cents(spent) * 100 >= cents(amount) * threshold ? BUDGET_STATUS.WARNING : BUDGET_STATUS.NORMAL
}

export function getBudgetStatus(percent, threshold = DEFAULT_ALERT_THRESHOLD) {
  if (percent >= 100) return BUDGET_STATUS.EXCEEDED
  if (percent >= threshold) return BUDGET_STATUS.WARNING
  return BUDGET_STATUS.NORMAL
}

/**
 * Spending is derived from transactions on every call and never stored. Only EXPENSE transactions in
 * the budget's category and inside [startDate, endDate] count. Transfers are a separate collection,
 * so they can never be included.
 */
export function calculateBudgetProgress(budget, transactions) {
  let spent = 0
  for (const t of transactions) {
    if (t.type !== TRANSACTION_TYPES.EXPENSE || t.categoryId !== budget.categoryId) continue
    if (t.date < budget.startDate || t.date > budget.endDate) continue
    spent += t.amount
  }
  spent = round(spent)
  const percent = budget.amount > 0 ? (spent / budget.amount) * 100 : 0

  return {
    budget,
    spent,
    remaining: round(budget.amount - spent),
    overspent: round(Math.max(0, spent - budget.amount)),
    percent,
    status: getBudgetStatusForAmounts(spent, budget.amount, budget.alertThreshold),
  }
}

export function getBudgetAlert(progress) {
  if (progress.status === BUDGET_STATUS.EXCEEDED) {
    return progress.overspent > 0 ? `Over budget by ${formatCurrency(progress.overspent)}` : 'Budget exceeded'
  }
  if (progress.status === BUDGET_STATUS.WARNING) {
    return `Approaching budget limit (${Math.round(progress.percent)}% used)`
  }
  return null
}

export const filterBudgetsForView = (budgets, { period, month, year }) =>
  budgets.filter((b) => b.period === period && b.year === year && (period === BUDGET_PERIODS.YEARLY || b.month === month))

export const sortByUtilization = (progressList) => [...progressList].sort((a, b) => b.percent - a.percent)

export function summarizeBudgets(progressList) {
  const totalBudget = round(progressList.reduce((sum, p) => sum + p.budget.amount, 0))
  const totalSpent = round(progressList.reduce((sum, p) => sum + p.spent, 0))
  return {
    count: progressList.length,
    totalBudget,
    totalSpent,
    remaining: round(totalBudget - totalSpent),
    utilization: totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0,
    overCount: progressList.filter((p) => p.status === BUDGET_STATUS.EXCEEDED).length,
    warningCount: progressList.filter((p) => p.status === BUDGET_STATUS.WARNING).length,
  }
}

export function buildBudgetProgress(budgets, transactions, view) {
  return sortByUtilization(filterBudgetsForView(budgets, view).map((b) => calculateBudgetProgress(b, transactions)))
}

// Dashboard view: monthly budgets for a 'yyyy-MM' month key.
export function buildMonthlyBudgetOverview(budgets, transactions, monthKey) {
  const [year, month] = monthKey.split('-').map(Number)
  const progress = buildBudgetProgress(budgets, transactions, { period: BUDGET_PERIODS.MONTHLY, month, year })
  return {
    progress,
    summary: summarizeBudgets(progress),
    exceeded: progress.filter((p) => p.status === BUDGET_STATUS.EXCEEDED).sort((a, b) => b.overspent - a.overspent),
  }
}

// Top spending categories, annotated with the budget status of that category (if it has a budget).
export function getTopSpending(breakdownItems, progressList, limit = 5) {
  const byCategory = new Map(progressList.map((p) => [p.budget.categoryId, p]))
  return breakdownItems.slice(0, limit).map((item) => ({ ...item, budgetStatus: byCategory.get(item.id)?.status ?? null }))
}
