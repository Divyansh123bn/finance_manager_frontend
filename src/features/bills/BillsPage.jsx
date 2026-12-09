import { AlertTriangle, CalendarClock, CalendarDays, CheckCircle2, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews'
import SummaryCard from '../../components/ui/SummaryCard'
import { BILL_STATUS_LABELS, filterBills, getBillMonthOptions } from '../../utils/bills'
import { formatCurrency } from '../../utils/finance'
import BillForm from './BillForm'
import { BillList, RecentPayments } from './BillList'
import BillTable from './BillTable'
import { useBills } from './useBills'

const filterClass = 'rounded-lg border border-navy-200 bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500'

export default function BillsPage() {
  const b = useBills()
  // dialog: { kind: 'form' | 'delete' | 'pay', target? }
  const [dialog, setDialog] = useState(null)
  const [filters, setFilters] = useState({ status: 'ALL', month: 'ALL' })
  const close = () => setDialog(null)
  const target = dialog?.target
  const { summary } = b.overview

  const monthOptions = useMemo(() => getBillMonthOptions(b.overview.all), [b.overview.all])
  const visible = useMemo(() => filterBills(b.overview.all, filters), [b.overview.all, filters])
  const openPay = (bill) => setDialog({ kind: 'pay', target: bill })

  let content
  if (b.loading) content = <LoadingState label="Loading bills..." />
  else if (b.error) content = <ErrorState message={b.error} onRetry={b.reload} />
  else if (b.overview.all.length === 0) {
    content = (
      <div className="card">
        <EmptyState
          title="No bills yet"
          description="Add your bills to get due-date reminders and one-click payments."
          action={
            <button type="button" onClick={() => setDialog({ kind: 'form' })} className="btn-primary mt-2">
              <Plus className="h-4 w-4" /> Add bill
            </button>
          }
        />
      </div>
    )
  } else {
    content = (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard label="Upcoming" value={summary.upcomingTotal} icon={CalendarClock} hint={`${summary.upcomingCount} unpaid bills`} />
          <SummaryCard label="Overdue" value={summary.overdueTotal} icon={AlertTriangle} hint={`${summary.overdueCount} overdue bills`} />
          <SummaryCard label="Paid This Month" value={summary.paidThisMonth} icon={CheckCircle2} hint="Bill payments recorded" />
          <SummaryCard label="Due This Month" value={summary.dueThisMonthTotal} icon={CalendarDays} hint={`${summary.dueThisMonthCount} unpaid bills`} />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          {b.overview.overdue.length > 0 && (
            <BillList title="Overdue" subtitle="Pay these as soon as possible" bills={b.overview.overdue} onPay={openPay} accent="border-l-red-500" emptyTitle="" />
          )}
          <BillList title="Next 7 Days" subtitle="Payment schedule for the coming week" bills={b.overview.nextSevenDays} onPay={openPay} emptyTitle="Nothing due this week" />
          <BillList title="Upcoming" subtitle="Unpaid bills that are not yet overdue" bills={b.overview.upcoming} onPay={openPay} emptyTitle="No upcoming bills" />
          <RecentPayments payments={b.overview.recentPaid} />
        </div>

        <section className="card">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-3">
            <h2 className="font-semibold text-navy-900">All Bills</h2>
            <div className="flex flex-wrap gap-2">
              <select aria-label="Filter by status" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className={filterClass}>
                <option value="ALL">All statuses</option>
                {Object.entries(BILL_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <select aria-label="Filter by month" value={filters.month} onChange={(e) => setFilters({ ...filters, month: e.target.value })} className={filterClass}>
                <option value="ALL">All months</option>
                {monthOptions.map((month) => (
                  <option key={month} value={month}>{month}</option>
                ))}
              </select>
            </div>
          </div>
          {visible.length === 0 ? (
            <EmptyState title="No matching bills" description="Try a different status or month." />
          ) : (
            <BillTable
              bills={visible}
              categoryById={b.categoryById}
              accountById={b.accountById}
              onPay={openPay}
              onEdit={(bill) => setDialog({ kind: 'form', target: bill })}
              onDelete={(bill) => setDialog({ kind: 'delete', target: bill })}
            />
          )}
        </section>
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Bills"
        description="Track due dates and pay bills"
        action={
          <button type="button" onClick={() => setDialog({ kind: 'form' })} disabled={b.loading || Boolean(b.error)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add bill
          </button>
        }
      />
      {content}

      {dialog?.kind === 'form' && (
        <Modal title={target ? 'Edit bill' : 'Add bill'} onClose={close}>
          <BillForm
            bill={target ?? null}
            categories={b.categories}
            accounts={b.accounts}
            onSubmit={async (payload) => {
              await b.save(payload, target?.id)
              close()
            }}
            onCancel={close}
          />
        </Modal>
      )}
      {dialog?.kind === 'pay' && (
        <ConfirmDialog
          title="Mark bill as paid"
          message={`Record a payment of ${formatCurrency(target.amount)} for "${target.name}" from ${b.accountById.get(target.accountId)?.name ?? 'its account'}? An expense transaction will be created.`}
          confirmLabel="Mark as paid"
          busyLabel="Recording..."
          tone="primary"
          onConfirm={async () => {
            await b.pay(target)
            close()
          }}
          onCancel={close}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete bill"
          message={`Delete "${target.name}"? Payments already recorded as transactions are kept.`}
          onConfirm={async () => {
            await b.remove(target.id)
            close()
          }}
          onCancel={close}
        />
      )}
    </>
  )
}
