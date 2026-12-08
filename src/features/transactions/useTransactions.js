import { useCallback, useMemo, useState } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { useLookups } from '../../hooks/useLookups'
import { useSettings } from '../../settings/SettingsContext'
import { transactionService } from '../../services'
import { TRANSACTION_STATUS } from '../../models/transaction'
import { ALL, applyFilters, DEFAULT_FILTERS, hasActiveFilters } from './filterTransactions'

const loadTransactions = () => transactionService.list()

export function useTransactions() {
  const tx = useAsync(loadTransactions, [])
  const lookups = useLookups()
  const { settings } = useSettings()
  // The saved default sort is the starting point and what "Clear filters" returns to.
  const { transactionSort } = settings.preferences
  const defaults = useMemo(() => ({ ...DEFAULT_FILTERS, sort: transactionSort }), [transactionSort])
  const [filters, setFilters] = useState(defaults)

  const setFilter = useCallback((name, value) => {
    setFilters((prev) => ({
      ...prev,
      [name]: value,
      // A category belongs to one type, so changing the type clears a stale category filter.
      ...(name === 'type' && { categoryId: ALL }),
    }))
  }, [])
  const clearFilters = useCallback(() => setFilters(defaults), [defaults])

  const visible = useMemo(() => applyFilters(tx.data, filters), [tx.data, filters])

  const { refresh, reload: reloadTransactions } = tx
  const { reload: reloadLookups } = lookups

  const save = useCallback(
    async (payload, id) => {
      if (id) await transactionService.update(id, payload)
      else await transactionService.create({ ...payload, status: TRANSACTION_STATUS.COMPLETED })
      await refresh()
    },
    [refresh],
  )

  const remove = useCallback(
    async (id) => {
      await transactionService.remove(id)
      await refresh()
    },
    [refresh],
  )

  const reload = useCallback(() => {
    reloadTransactions()
    reloadLookups()
  }, [reloadTransactions, reloadLookups])

  return {
    loading: tx.loading || lookups.loading,
    error: tx.error ?? lookups.error,
    reload,
    total: tx.data.length,
    visible,
    filters,
    setFilter,
    clearFilters,
    filtersActive: hasActiveFilters(filters, defaults),
    categories: lookups.categories,
    accounts: lookups.accounts,
    categoryById: lookups.categoryById,
    accountById: lookups.accountById,
    save,
    remove,
  }
}
