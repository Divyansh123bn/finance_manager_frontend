import { useCallback, useMemo } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { useLookups } from '../../hooks/useLookups'
import { budgetService, transactionService } from '../../services'
import { buildBudgetProgress, summarizeBudgets } from '../../utils/budgets'

const loadBudgets = () => budgetService.list()
const loadTransactions = () => transactionService.list()

// view: { period, month, year }. Progress is always derived from transactions, never stored.
export function useBudgets(view) {
  const budgetsResult = useAsync(loadBudgets, [])
  const transactionsResult = useAsync(loadTransactions, [])
  const lookups = useLookups()

  const budgets = budgetsResult.data
  const transactions = transactionsResult.data
  const { period, month, year } = view

  const expenseCategories = useMemo(() => lookups.categories.filter((c) => c.type === 'EXPENSE'), [lookups.categories])
  const progress = useMemo(
    () => buildBudgetProgress(budgets, transactions, { period, month, year }),
    [budgets, transactions, period, month, year],
  )
  const summary = useMemo(() => summarizeBudgets(progress), [progress])

  const { refresh, reload: reloadBudgets } = budgetsResult
  const { reload: reloadTransactions } = transactionsResult
  const { reload: reloadLookups } = lookups

  const reload = useCallback(() => {
    reloadBudgets()
    reloadTransactions()
    reloadLookups()
  }, [reloadBudgets, reloadTransactions, reloadLookups])

  const save = useCallback(
    async (payload, id) => {
      if (id) await budgetService.update(id, payload)
      else await budgetService.create(payload)
      await refresh()
    },
    [refresh],
  )

  const remove = useCallback(
    async (id) => {
      await budgetService.remove(id)
      await refresh()
    },
    [refresh],
  )

  return {
    loading: budgetsResult.loading || transactionsResult.loading || lookups.loading,
    error: budgetsResult.error ?? transactionsResult.error ?? lookups.error,
    reload,
    budgets,
    progress,
    summary,
    expenseCategories,
    categoryById: lookups.categoryById,
    save,
    remove,
  }
}
