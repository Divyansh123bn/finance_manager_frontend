import { useCallback, useMemo } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { categoryService, transactionService } from '../../services'

const loadCategories = () => categoryService.list()
const loadTransactions = () => transactionService.list()

export function useCategories() {
  const categoriesResult = useAsync(loadCategories, [])
  const tx = useAsync(loadTransactions, [])

  // Transactions are loaded only to show how much each category is used.
  const usage = useMemo(() => {
    const counts = new Map()
    for (const t of tx.data) counts.set(t.categoryId, (counts.get(t.categoryId) ?? 0) + 1)
    return counts
  }, [tx.data])

  const { refresh, reload: reloadCategories } = categoriesResult
  const { reload: reloadTransactions } = tx

  const save = useCallback(
    async (payload, id) => {
      if (id) await categoryService.update(id, payload)
      else await categoryService.create(payload)
      await refresh()
    },
    [refresh],
  )

  const remove = useCallback(
    async (id) => {
      await categoryService.remove(id)
      await refresh()
    },
    [refresh],
  )

  const reload = useCallback(() => {
    reloadCategories()
    reloadTransactions()
  }, [reloadCategories, reloadTransactions])

  return {
    loading: categoriesResult.loading || tx.loading,
    error: categoriesResult.error ?? tx.error,
    reload,
    categories: categoriesResult.data,
    usage,
    save,
    remove,
  }
}
