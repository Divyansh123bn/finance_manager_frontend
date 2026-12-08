import { addDays, format, parseISO } from 'date-fns'
import { useCallback, useMemo } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { useLookups } from '../../hooks/useLookups'
import { recurringService, transactionService } from '../../services'
import { processAfterChange } from '../../services/recurringProcessor'
import { todayISO } from '../../utils/finance'
import {
  buildRecurringRecord,
  getUpcomingOccurrences,
  isRecurringTransaction,
  RECURRING_STATUS,
  resumeSchedule,
  summarizeRecurring,
} from '../../utils/recurrence'

const UPCOMING_DAYS = 60
const loadRecurring = () => recurringService.list()
const loadTransactions = () => transactionService.list()

export function useRecurring() {
  const rec = useAsync(loadRecurring, [])
  const tx = useAsync(loadTransactions, [])
  const lookups = useLookups()
  const items = rec.data

  const summary = useMemo(() => summarizeRecurring(items), [items])
  const upcoming = useMemo(() => {
    const today = todayISO()
    return getUpcomingOccurrences(items, today, format(addDays(parseISO(today), UPCOMING_DAYS), 'yyyy-MM-dd')).slice(0, 8)
  }, [items])

  const { refresh: refreshRecurring, reload: reloadRecurring } = rec
  const { refresh: refreshTransactions, reload: reloadTransactions } = tx
  const { reload: reloadLookups } = lookups

  // Every change is followed by a generation pass, so newly due occurrences appear immediately.
  const sync = useCallback(async () => {
    await processAfterChange()
    await Promise.all([refreshRecurring(), refreshTransactions()])
  }, [refreshRecurring, refreshTransactions])

  const save = useCallback(
    async (payload, existing) => {
      const record = buildRecurringRecord(payload, existing)
      if (existing) await recurringService.update(existing.id, record)
      else await recurringService.create(record)
      await sync()
    },
    [sync],
  )

  const setPaused = useCallback(
    async (recurring, paused) => {
      const changes = paused ? { status: RECURRING_STATUS.PAUSED } : resumeSchedule(recurring, todayISO())
      await recurringService.update(recurring.id, changes)
      await sync()
    },
    [sync],
  )

  const remove = useCallback(
    async (id) => {
      await recurringService.remove(id)
      await refreshRecurring()
    },
    [refreshRecurring],
  )

  const getHistory = useCallback(
    (recurringId) => tx.data.filter((t) => isRecurringTransaction(t, recurringId)).sort((a, b) => b.date.localeCompare(a.date)),
    [tx.data],
  )

  const reload = useCallback(() => {
    reloadRecurring()
    reloadTransactions()
    reloadLookups()
  }, [reloadRecurring, reloadTransactions, reloadLookups])

  return {
    loading: rec.loading || tx.loading || lookups.loading,
    error: rec.error ?? tx.error ?? lookups.error,
    reload,
    items,
    summary,
    upcoming,
    categories: lookups.categories,
    accounts: lookups.accounts,
    categoryById: lookups.categoryById,
    accountById: lookups.accountById,
    save,
    setPaused,
    remove,
    getHistory,
  }
}
