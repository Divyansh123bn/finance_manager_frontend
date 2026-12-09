import { Plus } from 'lucide-react'
import { useState } from 'react'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews'
import TransactionFilters from './TransactionFilters'
import TransactionForm from './TransactionForm'
import TransactionTable from './TransactionTable'
import { useTransactions } from './useTransactions'

export default function TransactionsPage() {
  const t = useTransactions()
  // formTarget: null = closed, {} = add, transaction = edit
  const [formTarget, setFormTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const closeForm = () => setFormTarget(null)

  const handleSave = async (payload) => {
    await t.save(payload, formTarget?.id)
    closeForm()
  }

  const handleDelete = async () => {
    await t.remove(deleteTarget.id)
    setDeleteTarget(null)
  }

  let content
  if (t.loading) content = <LoadingState label="Loading transactions..." />
  else if (t.error) content = <ErrorState message={t.error} onRetry={t.reload} />
  else if (t.total === 0) {
    content = (
      <EmptyState
        title="No transactions yet"
        description="Add your first transaction to start tracking your money."
        action={
          <button type="button" onClick={() => setFormTarget({})} className="btn-primary mt-2">
            <Plus className="h-4 w-4" /> Add transaction
          </button>
        }
      />
    )
  } else if (t.visible.length === 0) {
    content = (
      <EmptyState
        title="No matching transactions"
        description="Try adjusting your search or filters."
        action={
          <button type="button" onClick={t.clearFilters} className="mt-2 text-sm font-medium text-emerald-700 hover:underline">
            Clear all filters
          </button>
        }
      />
    )
  } else {
    content = (
      <>
        <TransactionTable
          transactions={t.visible}
          categoryById={t.categoryById}
          accountById={t.accountById}
          onEdit={setFormTarget}
          onDelete={setDeleteTarget}
        />
        <p className="border-t border-navy-100 px-4 py-3 text-xs text-navy-500">
          Showing {t.visible.length} of {t.total} transactions
        </p>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Transactions"
        description="Track your income and expenses"
        action={
          <button type="button" onClick={() => setFormTarget({})} disabled={t.loading || Boolean(t.error)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add transaction
          </button>
        }
      />

      <TransactionFilters
        filters={t.filters}
        onChange={t.setFilter}
        onClear={t.clearFilters}
        canClear={t.filtersActive}
        categories={t.categories}
        accounts={t.accounts}
      />

      <div className="card">{content}</div>

      {formTarget && (
        <Modal title={formTarget.id ? 'Edit transaction' : 'Add transaction'} onClose={closeForm}>
          <TransactionForm
            transaction={formTarget.id ? formTarget : null}
            categories={t.categories}
            accounts={t.accounts}
            onSubmit={handleSave}
            onCancel={closeForm}
          />
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete transaction"
          message={`Delete "${deleteTarget.title}"? This cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </>
  )
}
