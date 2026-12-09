import { useCallback, useMemo } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { useLookups } from '../../hooks/useLookups'
import { billService, budgetService, contributionService, recurringService, transactionService, transferService } from '../../services'
import {
  buildExpenseBreakdown,
  buildMonthlyComparison,
  buildSummary,
  getRecentTransactions,
} from '../../utils/dashboard'
import { buildBillsOverview } from '../../utils/bills'
import { buildMonthlyBudgetOverview, getTopSpending } from '../../utils/budgets'
import { todayISO } from '../../utils/finance'
import { summarizeRecurring } from '../../utils/recurrence'

const loadTransactions = () => transactionService.list()
const loadTransfers = () => transferService.list()
const loadBudgets = () => budgetService.list()
const loadBills = () => billService.list()
const loadContributions = () => contributionService.list()
const loadRecurring = () => recurringService.list()

// Derives all dashboard figures client-side. A future backend endpoint (e.g. GET /dashboard?month=)
// can replace this hook without touching the dashboard components.
export function useDashboard(monthKey) {
  const tx = useAsync(loadTransactions, [])
  const transfersResult = useAsync(loadTransfers, [])
  const budgetsResult = useAsync(loadBudgets, [])
  const billsResult = useAsync(loadBills, [])
  const goalEntriesResult = useAsync(loadContributions, [])
  const recurringResult = useAsync(loadRecurring, [])
  const lookups = useLookups()
  const transactions = tx.data
  const transfers = transfersResult.data
  const { accounts, categories } = lookups

  const summary = useMemo(() => buildSummary(transactions, accounts, transfers, monthKey, goalEntriesResult.data), [transactions, accounts, transfers, monthKey, goalEntriesResult.data])
  const monthlyComparison = useMemo(() => buildMonthlyComparison(transactions, monthKey), [transactions, monthKey])
  const expenseBreakdown = useMemo(
    () => buildExpenseBreakdown(transactions, categories, monthKey),
    [transactions, categories, monthKey],
  )
  const recentTransactions = useMemo(() => getRecentTransactions(transactions, monthKey), [transactions, monthKey])
  const budgetOverview = useMemo(
    () => buildMonthlyBudgetOverview(budgetsResult.data, transactions, monthKey),
    [budgetsResult.data, transactions, monthKey],
  )
  const topSpending = useMemo(
    () => getTopSpending(expenseBreakdown.items, budgetOverview.progress),
    [expenseBreakdown, budgetOverview],
  )

  const billsOverview = useMemo(
    () => buildBillsOverview(billsResult.data, transactions, todayISO()),
    [billsResult.data, transactions],
  )
  const recurringSummary = useMemo(() => summarizeRecurring(recurringResult.data), [recurringResult.data])

  const { reload: reloadTransactions } = tx
  const { reload: reloadTransfers } = transfersResult
  const { reload: reloadBudgets } = budgetsResult
  const { reload: reloadBills } = billsResult
  const { reload: reloadGoalEntries } = goalEntriesResult
  const { reload: reloadRecurring } = recurringResult
  const { reload: reloadLookups } = lookups
  const reload = useCallback(() => {
    reloadTransactions()
    reloadTransfers()
    reloadBudgets()
    reloadBills()
    reloadGoalEntries()
    reloadRecurring()
    reloadLookups()
  }, [reloadTransactions, reloadTransfers, reloadBudgets, reloadBills, reloadGoalEntries, reloadRecurring, reloadLookups])

  return {
    loading: tx.loading || transfersResult.loading || budgetsResult.loading || billsResult.loading || goalEntriesResult.loading || recurringResult.loading || lookups.loading,
    error: tx.error ?? transfersResult.error ?? budgetsResult.error ?? billsResult.error ?? goalEntriesResult.error ?? recurringResult.error ?? lookups.error,
    reload,
    isEmpty: transactions.length === 0,
    summary,
    monthlyComparison,
    expenseBreakdown,
    recentTransactions,
    budgetOverview,
    topSpending,
    billsOverview,
    recurringSummary,
    categoryById: lookups.categoryById,
    accountById: lookups.accountById,
  }
}
