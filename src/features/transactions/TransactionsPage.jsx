import { Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews'
import { useAsync } from '../../hooks/useAsync'
import { useLookups } from '../../hooks/useLookups'
import { transactionService } from '../../services'
import { getErrorMessage } from '../../services/apiClient'
import TransactionForm from './TransactionForm'
import TransactionTable from './TransactionTable'

const loadTransactions = () => transactionService.list()

export default function TransactionsPage() {
  const tx = useAsync(loadTransactions, [])
  const lookups = useLookups()
  const [typeFilter, setTypeFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null) // null = closed, {} = new, transaction = edit
  const [actionError, setActionError] = useState(null)

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return [...tx.data]
      .filter((t) => typeFilter === 'all' || t.type === typeFilter)
      .filter((t) => !term || t.description.toLowerCase().includes(term))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [tx.data, typeFilter, search])

  const handleSubmit = async (values) => {
    if (editing?.id) await transactionService.update(editing.id, values)
    else await transactionService.create({ ...values, status: 'completed' })
    setEditing(null)
    await tx.reload()
  }

  const handleDelete = async (transaction) => {
    if (!window.confirm(`Delete "${transaction.description}"?`)) return
    setActionError(null)
    try {
      await transactionService.remove(transaction.id)
      await tx.reload()
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  const loading = tx.loading || lookups.loading
  const error = tx.error ?? lookups.error

  let content
  if (loading) content = <LoadingState label="Loading transactions..." />
  else if (error) {
    content = (
      <ErrorState
        message={error}
        onRetry={() => {
          tx.reload()
          lookups.reload()
        }}
      />
    )
  } else if (tx.data.length === 0) {
    content = <EmptyState title="No transactions yet" description="Use “Add transaction” to record your first one." />
  } else if (visible.length === 0) {
    content = <EmptyState title="No matching transactions" description="Try a different search or filter." />
  } else {
    content = (
      <TransactionTable
        transactions={visible}
        categoryById={lookups.categoryById}
        accountById={lookups.accountById}
        onEdit={setEditing}
        onDelete={handleDelete}
      />
    )
  }

  return (
    <>
      <PageHeader
        title="Transactions"
        description="Track your income and expenses"
        action={
          <button
            type="button"
            onClick={() => setEditing({})}
            disabled={loading || Boolean(error)}
            className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" /> Add transaction
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description..."
            aria-label="Search transactions"
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by type"
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
      </div>

      {actionError && <p role="alert" className="mb-3 text-sm text-red-600">{actionError}</p>}

      <div className="card">{content}</div>

      {editing && (
        <Modal title={editing.id ? 'Edit transaction' : 'Add transaction'} onClose={() => setEditing(null)}>
          <TransactionForm
            initial={editing.id ? editing : null}
            categories={lookups.categories}
            accounts={lookups.accounts}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </>
  )
}
