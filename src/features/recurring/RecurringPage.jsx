import { Pause, Plus, Repeat, TrendingDown, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews'
import SummaryCard from '../../components/ui/SummaryCard'
import { getErrorMessage } from '../../services/apiClient'
import RecurringForm from './RecurringForm'
import RecurringHistoryModal from './RecurringHistoryModal'
import RecurringTable from './RecurringTable'
import UpcomingOccurrences from './UpcomingOccurrences'
import { useRecurring } from './useRecurring'

export default function RecurringPage() {
  const r = useRecurring()
  // dialog: { kind: 'form' | 'delete' | 'history', target? }
  const [dialog, setDialog] = useState(null)
  const [actionError, setActionError] = useState(null)
  const close = () => setDialog(null)
  const target = dialog?.target

  const handleTogglePause = async (item) => {
    setActionError(null)
    try {
      await r.setPaused(item, item.status === 'ACTIVE')
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  let content
  if (r.loading) content = <LoadingState label="Loading recurring transactions..." />
  else if (r.error) content = <ErrorState message={r.error} onRetry={r.reload} />
  else if (r.items.length === 0) {
    content = (
      <div className="card">
        <EmptyState
          title="No recurring transactions yet"
          description="Automate salary, rent, subscriptions and other regular payments."
          action={
            <button type="button" onClick={() => setDialog({ kind: 'form' })} className="btn-primary mt-2">
              <Plus className="h-4 w-4" /> Add recurring
            </button>
          }
        />
      </div>
    )
  } else {
    content = (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard label="Recurring Income" value={r.summary.incomePerMonth} icon={TrendingUp} hint="Per month, active items" />
          <SummaryCard label="Recurring Expenses" value={r.summary.expensePerMonth} icon={TrendingDown} hint="Per month, active items" />
          <SummaryCard label="Active" value={r.summary.activeCount} icon={Repeat} formatValue={String} hint="Generating transactions" />
          <SummaryCard label="Paused" value={r.summary.pausedCount} icon={Pause} formatValue={String} hint="Not generating" />
        </div>
        {actionError && <p role="alert" className="text-sm text-red-600">{actionError}</p>}
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="card xl:col-span-2">
            <RecurringTable
              items={r.items}
              categoryById={r.categoryById}
              accountById={r.accountById}
              onEdit={(item) => setDialog({ kind: 'form', target: item })}
              onDelete={(item) => setDialog({ kind: 'delete', target: item })}
              onTogglePause={handleTogglePause}
              onHistory={(item) => setDialog({ kind: 'history', target: item })}
            />
          </div>
          <UpcomingOccurrences occurrences={r.upcoming} />
        </div>
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Recurring Transactions"
        description="Income and expenses that repeat on a schedule"
        action={
          <button type="button" onClick={() => setDialog({ kind: 'form' })} disabled={r.loading || Boolean(r.error)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add recurring
          </button>
        }
      />
      {content}

      {dialog?.kind === 'form' && (
        <Modal title={target ? 'Edit recurring transaction' : 'Add recurring transaction'} onClose={close}>
          <RecurringForm
            recurring={target ?? null}
            categories={r.categories}
            accounts={r.accounts}
            onSubmit={async (payload) => {
              await r.save(payload, target ?? null)
              close()
            }}
            onCancel={close}
          />
        </Modal>
      )}
      {dialog?.kind === 'history' && (
        <RecurringHistoryModal recurring={target} transactions={r.getHistory(target.id)} onClose={close} />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete recurring transaction"
          message={`Delete "${target.title}"? No more transactions will be generated. Transactions already created are kept.`}
          onConfirm={async () => {
            await r.remove(target.id)
            close()
          }}
          onCancel={close}
        />
      )}
    </>
  )
}
