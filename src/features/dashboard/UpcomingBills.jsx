import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/StateViews'
import { useSettings } from '../../settings/SettingsContext'
import { BILL_STATUS_LABELS, BILL_STATUS_TONE } from '../../utils/bills'
import { formatCurrency, formatDate } from '../../utils/finance'

const REMINDER_LIMIT = 4

export default function UpcomingBills({ overview }) {
  const { billReminders, overdueBills } = useSettings().settings.notifications
  const { summary, overdue, upcoming } = overview
  const reminders = [...(overdueBills ? overdue : []), ...(billReminders ? upcoming : [])].slice(0, REMINDER_LIMIT)
  const total = (billReminders ? summary.upcomingTotal : 0) + (overdueBills ? summary.overdueTotal : 0)

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-navy-900">Upcoming Bills</h2>
          <p className="text-sm text-navy-500">Reminders for unpaid bills</p>
        </div>
        <Link to="/bills" className="text-sm font-medium text-emerald-700 hover:underline">View all</Link>
      </div>

      {!billReminders && !overdueBills ? (
        <EmptyState title="Bill reminders are off" description="Turn them on in Settings > Notifications." />
      ) : reminders.length === 0 ? (
        <EmptyState title="No unpaid bills" />
      ) : (
        <>
          <p className="text-xs text-navy-500">Total upcoming payments</p>
          <p className="text-xl font-semibold text-navy-900">{formatCurrency(total)}</p>
          {overdueBills && summary.overdueCount > 0 && (
            <p className="mt-1 text-xs font-medium text-red-600">
              {summary.overdueCount} overdue ({formatCurrency(summary.overdueTotal)})
            </p>
          )}
          <ul className="mt-3 divide-y divide-navy-100">
            {reminders.map((bill) => (
              <li key={bill.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-navy-900">{bill.name}</p>
                  <p className="flex items-center gap-1.5 text-xs text-navy-500">
                    {formatDate(bill.dueDate)}
                    <Badge tone={BILL_STATUS_TONE[bill.displayStatus]}>{BILL_STATUS_LABELS[bill.displayStatus]}</Badge>
                  </p>
                </div>
                <span className="shrink-0 font-medium text-navy-900">{formatCurrency(bill.amount)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
