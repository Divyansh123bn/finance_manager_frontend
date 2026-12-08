import { ArrowLeftRight, Landmark, Plus, Wallet } from 'lucide-react'
import { useState } from 'react'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews'
import SummaryCard from '../../components/ui/SummaryCard'
import { getErrorMessage } from '../../services/apiClient'
import { formatCurrency } from '../../utils/finance'
import AccountCard from './AccountCard'
import AccountDetailsModal from './AccountDetailsModal'
import AccountDistributionChart from './AccountDistributionChart'
import AccountForm from './AccountForm'
import TransferForm from './TransferForm'
import TransferHistory from './TransferHistory'
import { useAccounts } from './useAccounts'

export default function AccountsPage() {
  const a = useAccounts()
  // dialog: { kind: 'form' | 'view' | 'transfer' | 'archive' | 'delete' | 'deleteTransfer', target? }
  const [dialog, setDialog] = useState(null)
  const [actionError, setActionError] = useState(null)

  const close = () => setDialog(null)
  const open = (kind, target) => setDialog({ kind, target })

  const balanceOf = (account) => a.balances.get(account.id)?.balance ?? 0

  const handleRestore = async (account) => {
    setActionError(null)
    try {
      await a.setArchived(account, false)
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  const canTransfer = a.activeAccounts.length >= 2

  let content
  if (a.loading) content = <LoadingState label="Loading accounts..." />
  else if (a.error) content = <ErrorState message={a.error} onRetry={a.reload} />
  else if (a.accounts.length === 0) {
    content = (
      <div className="card">
        <EmptyState
          title="No accounts yet"
          description="Create an account to start tracking balances."
          action={
            <button type="button" onClick={() => open('form')} className="btn-primary mt-2">
              <Plus className="h-4 w-4" /> Add account
            </button>
          }
        />
      </div>
    )
  } else {
    const renderCard = (account) => (
      <AccountCard
        key={account.id}
        account={account}
        balance={balanceOf(account)}
        usage={a.getUsage(account.id)}
        onView={(target) => open('view', target)}
        onEdit={(target) => open('form', target)}
        onToggleArchive={(target) => (target.isActive ? open('archive', target) : handleRestore(target))}
        onDelete={(target) => open('delete', target)}
      />
    )

    content = (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <SummaryCard label="Total Balance" value={a.totalBalance} icon={Wallet} hint="Across all accounts" />
          <SummaryCard
            label="Active Accounts"
            value={a.activeAccounts.length}
            icon={Landmark}
            formatValue={String}
            hint={a.archivedAccounts.length ? `${a.archivedAccounts.length} archived` : 'No archived accounts'}
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <AccountDistributionChart distribution={a.distribution} />
          <TransferHistory transfers={a.sortedTransfers} accountById={a.accountById} onDelete={(t) => open('deleteTransfer', t)} />
        </div>

        {actionError && <p role="alert" className="text-sm text-red-600">{actionError}</p>}

        <section aria-label="Active accounts">
          <h2 className="mb-3 font-semibold text-navy-900">Accounts</h2>
          {a.activeAccounts.length === 0 ? (
            <div className="card"><EmptyState title="No active accounts" description="Restore an archived account or add a new one." /></div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{a.activeAccounts.map(renderCard)}</div>
          )}
        </section>

        {a.archivedAccounts.length > 0 && (
          <section aria-label="Archived accounts">
            <h2 className="mb-3 font-semibold text-navy-900">Archived</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{a.archivedAccounts.map(renderCard)}</div>
          </section>
        )}
      </div>
    )
  }

  const target = dialog?.target

  return (
    <>
      <PageHeader
        title="Accounts"
        description="Manage your accounts, balances and transfers"
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => open('transfer')}
              disabled={a.loading || !canTransfer}
              title={canTransfer ? undefined : 'You need at least two active accounts to transfer money'}
              className="inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-white px-4 py-2 text-sm font-medium text-navy-800 hover:bg-navy-50 disabled:opacity-50"
            >
              <ArrowLeftRight className="h-4 w-4" /> Transfer
            </button>
            <button type="button" onClick={() => open('form')} disabled={a.loading || Boolean(a.error)} className="btn-primary">
              <Plus className="h-4 w-4" /> Add account
            </button>
          </div>
        }
      />

      {content}

      {dialog?.kind === 'form' && (
        <Modal title={target ? 'Edit account' : 'Add account'} onClose={close}>
          <AccountForm
            account={target ?? null}
            accounts={a.accounts}
            onSubmit={async (payload) => {
              await a.saveAccount(payload, target?.id)
              close()
            }}
            onCancel={close}
          />
        </Modal>
      )}

      {dialog?.kind === 'view' && (
        <AccountDetailsModal
          account={target}
          breakdown={a.balances.get(target.id)}
          transactions={a.transactions}
          transfers={a.transfers}
          accountById={a.accountById}
          onClose={close}
        />
      )}

      {dialog?.kind === 'transfer' && (
        <Modal title="Transfer between accounts" onClose={close}>
          <TransferForm
            activeAccounts={a.activeAccounts}
            balances={a.balances}
            onSubmit={async (payload) => {
              await a.createTransfer(payload)
              close()
            }}
            onCancel={close}
          />
        </Modal>
      )}

      {dialog?.kind === 'archive' && (
        <ConfirmDialog
          title="Archive account"
          message={`Archive "${target.name}"? It will no longer be available for new transactions or transfers. ${
            balanceOf(target) !== 0
              ? `Its balance of ${formatCurrency(balanceOf(target), target.currency)} still counts toward your total balance. `
              : ''
          }You can restore it at any time.`}
          confirmLabel="Archive"
          busyLabel="Archiving..."
          tone="primary"
          onConfirm={async () => {
            await a.setArchived(target, true)
            close()
          }}
          onCancel={close}
        />
      )}

      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete account"
          message={`Delete "${target.name}"? This cannot be undone.`}
          onConfirm={async () => {
            await a.removeAccount(target.id)
            close()
          }}
          onCancel={close}
        />
      )}

      {dialog?.kind === 'deleteTransfer' && (
        <ConfirmDialog
          title="Delete transfer"
          message={`Delete this transfer of ${formatCurrency(target.amount)}? Both account balances will be recalculated.`}
          onConfirm={async () => {
            await a.removeTransfer(target.id)
            close()
          }}
          onCancel={close}
        />
      )}
    </>
  )
}
