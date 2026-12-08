import { useCallback, useMemo } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { useLookups } from '../../hooks/useLookups'
import { transactionService } from '../../services'
import {
  buildExpenseBreakdown,
  buildMonthlyComparison,
  buildSummary,
  getRecentTransactions,
} from '../../utils/dashboard'

const loadTransactions = () => transactionService.list()

// Derives all dashboard figures client-side. A future backend endpoint (e.g. GET /dashboard?month=)
// can replace this hook without touching the dashboard components.
export function useDashboard(monthKey) {
  const tx = useAsync(loadTransactions, [])
  const lookups = useLookups()
  const transactions = tx.data
  const { accounts, categories } = lookups

  const summary = useMemo(() => buildSummary(transactions, accounts, monthKey), [transactions, accounts, monthKey])
  const monthlyComparison = useMemo(() => buildMonthlyComparison(transactions, monthKey), [transactions, monthKey])
  const expenseBreakdown = useMemo(
    () => buildExpenseBreakdown(transactions, categories, monthKey),
    [transactions, categories, monthKey],
  )
  const recentTransactions = useMemo(() => getRecentTransactions(transactions, monthKey), [transactions, monthKey])

  const { reload: reloadTransactions } = tx
  const { reload: reloadLookups } = lookups
  const reload = useCallback(() => {
    reloadTransactions()
    reloadLookups()
  }, [reloadTransactions, reloadLookups])

  return {
    loading: tx.loading || lookups.loading,
    error: tx.error ?? lookups.error,
    reload,
    isEmpty: transactions.length === 0,
    summary,
    monthlyComparison,
    expenseBreakdown,
    recentTransactions,
    categoryById: lookups.categoryById,
    accountById: lookups.accountById,
  }
}
