import { useCallback, useMemo } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { useLookups } from '../../hooks/useLookups'
import { BILL_PAYMENT_STATE } from '../../models/bill'
import { billService, transactionService } from '../../services'
import { buildBillsOverview } from '../../utils/bills'
import { todayISO } from '../../utils/finance'

const loadBills = () => billService.list()
const loadTransactions = () => transactionService.list()

export function useBills() {
  const billsResult = useAsync(loadBills, [])
  const tx = useAsync(loadTransactions, [])
  const lookups = useLookups()

  const today = todayISO()
  const overview = useMemo(() => buildBillsOverview(billsResult.data, tx.data, today), [billsResult.data, tx.data, today])

  const { refresh: refreshBills, reload: reloadBills } = billsResult
  const { refresh: refreshTransactions, reload: reloadTransactions } = tx
  const { reload: reloadLookups } = lookups

  const save = useCallback(
    async (payload, id) => {
      if (id) await billService.update(id, payload)
      else await billService.create({ ...payload, status: BILL_PAYMENT_STATE.PENDING, paidDate: null })
      await refreshBills()
    },
    [refreshBills],
  )

  const remove = useCallback(
    async (id) => {
      await billService.remove(id)
      await refreshBills()
    },
    [refreshBills],
  )

  const pay = useCallback(
    async (bill) => {
      try {
        await billService.pay(bill)
      } finally {
        // Also after a refusal (for example "already paid"), so the list shows the bill's real state.
        await Promise.all([refreshBills(), refreshTransactions()])
      }
    },
    [refreshBills, refreshTransactions],
  )

  const reload = useCallback(() => {
    reloadBills()
    reloadTransactions()
    reloadLookups()
  }, [reloadBills, reloadTransactions, reloadLookups])

  return {
    loading: billsResult.loading || tx.loading || lookups.loading,
    error: billsResult.error ?? tx.error ?? lookups.error,
    reload,
    overview,
    today,
    categories: lookups.categories,
    accounts: lookups.accounts,
    categoryById: lookups.categoryById,
    accountById: lookups.accountById,
    save,
    remove,
    pay,
  }
}
