import { useCallback, useMemo } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { useLookups } from '../../hooks/useLookups'
import { budgetService, contributionService, transactionService, transferService } from '../../services'
import { buildReport, resolveDateRange } from '../../utils/reports'

const loadTransactions = () => transactionService.list()
const loadTransfers = () => transferService.list()
const loadBudgets = () => budgetService.list()
const loadContributions = () => contributionService.list()

// Reads the same services as every other module; nothing is stored or duplicated here.
export function useReports({ preset, customStart, customEnd }) {
  const tx = useAsync(loadTransactions, [])
  const transfers = useAsync(loadTransfers, [])
  const budgets = useAsync(loadBudgets, [])
  const goalEntries = useAsync(loadContributions, [])
  const lookups = useLookups()

  const range = useMemo(() => resolveDateRange({ preset, customStart, customEnd }), [preset, customStart, customEnd])

  const report = useMemo(
    () =>
      range
        ? buildReport({
            transactions: tx.data,
            accounts: lookups.accounts,
            categories: lookups.categories,
            transfers: transfers.data,
            budgets: budgets.data,
            goalEntries: goalEntries.data,
            range,
          })
        : null,
    [range, tx.data, lookups.accounts, lookups.categories, transfers.data, budgets.data, goalEntries.data],
  )

  const { reload: reloadTx } = tx
  const { reload: reloadTransfers } = transfers
  const { reload: reloadBudgets } = budgets
  const { reload: reloadGoalEntries } = goalEntries
  const { reload: reloadLookups } = lookups
  const reload = useCallback(() => {
    reloadTx()
    reloadTransfers()
    reloadBudgets()
    reloadGoalEntries()
    reloadLookups()
  }, [reloadTx, reloadTransfers, reloadBudgets, reloadGoalEntries, reloadLookups])

  return {
    loading: tx.loading || transfers.loading || budgets.loading || goalEntries.loading || lookups.loading,
    error: tx.error ?? transfers.error ?? budgets.error ?? goalEntries.error ?? lookups.error,
    reload,
    range,
    report,
    categoryById: lookups.categoryById,
    accountById: lookups.accountById,
  }
}
