import { useCallback, useMemo } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { toAccountPayload } from '../../models/account'
import { accountService, contributionService, transactionService, transferService } from '../../services'
import {
  calculateAccountBalances,
  getAccountUsage,
  getBalanceDistribution,
  sumBalances,
} from '../../utils/accounts'

const loadAccounts = () => accountService.list()
const loadTransactions = () => transactionService.list()
const loadTransfers = () => transferService.list()
const loadContributions = () => contributionService.list()

export function useAccounts() {
  const accountsResult = useAsync(loadAccounts, [])
  const transactionsResult = useAsync(loadTransactions, [])
  const transfersResult = useAsync(loadTransfers, [])
  const goalEntriesResult = useAsync(loadContributions, [])

  const accounts = accountsResult.data
  const transactions = transactionsResult.data
  const transfers = transfersResult.data
  const goalEntries = goalEntriesResult.data

  // Balances are derived on every render of new data, never stored.
  const balances = useMemo(
    () => calculateAccountBalances(accounts, transactions, transfers, { goalEntries }),
    [accounts, transactions, transfers, goalEntries],
  )
  const totalBalance = useMemo(() => sumBalances(balances), [balances])
  const distribution = useMemo(() => getBalanceDistribution(accounts, balances), [accounts, balances])
  const accountById = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts])

  const activeAccounts = useMemo(() => accounts.filter((a) => a.isActive), [accounts])
  const archivedAccounts = useMemo(() => accounts.filter((a) => !a.isActive), [accounts])
  const sortedTransfers = useMemo(
    () => [...transfers].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [transfers],
  )

  const { refresh: refreshAccounts, reload: reloadAccounts } = accountsResult
  const { reload: reloadTransactions } = transactionsResult
  const { refresh: refreshTransfers, reload: reloadTransfers } = transfersResult
  const { reload: reloadGoalEntries } = goalEntriesResult

  const reload = useCallback(() => {
    reloadAccounts()
    reloadTransactions()
    reloadTransfers()
    reloadGoalEntries()
  }, [reloadAccounts, reloadTransactions, reloadTransfers, reloadGoalEntries])

  const saveAccount = useCallback(
    async (payload, id) => {
      if (id) await accountService.update(id, payload)
      else await accountService.create(payload)
      await refreshAccounts()
    },
    [refreshAccounts],
  )

  const setArchived = useCallback(
    async (account, archived) => {
      await accountService.update(account.id, { ...toAccountPayload(account, !archived) })
      await refreshAccounts()
    },
    [refreshAccounts],
  )

  const removeAccount = useCallback(
    async (id) => {
      await accountService.remove(id)
      await refreshAccounts()
    },
    [refreshAccounts],
  )

  const createTransfer = useCallback(
    async (payload) => {
      await transferService.create(payload)
      await refreshTransfers()
    },
    [refreshTransfers],
  )

  const removeTransfer = useCallback(
    async (id) => {
      await transferService.remove(id)
      await refreshTransfers()
    },
    [refreshTransfers],
  )

  const getUsage = useCallback(
    (accountId) => getAccountUsage(accountId, transactions, transfers),
    [transactions, transfers],
  )

  return {
    loading: accountsResult.loading || transactionsResult.loading || transfersResult.loading || goalEntriesResult.loading,
    error: accountsResult.error ?? transactionsResult.error ?? transfersResult.error ?? goalEntriesResult.error,
    reload,
    accounts,
    activeAccounts,
    archivedAccounts,
    accountById,
    transactions,
    transfers,
    sortedTransfers,
    balances,
    totalBalance,
    distribution,
    getUsage,
    saveAccount,
    setArchived,
    removeAccount,
    createTransfer,
    removeTransfer,
  }
}
