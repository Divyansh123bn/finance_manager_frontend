import { CheckCircle2 } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/StateViews'
import { BILL_STATUS_LABELS, BILL_STATUS_TONE } from '../../utils/bills'
import { formatCurrency, formatDate } from '../../utils/finance'

// Compact list of bills (each with a derived displayStatus) and an optional Pay action.
export function BillList({ title, subtitle, bills, emptyTitle, onPay, accent }) {
  return (
    <section className={`card p-5 ${accent ? `border-l-4 ${accent}` : ''}`}>
      <h2 className="font-semibold text-navy-900">{title}</h2>
      {subtitle && <p className="text-sm text-navy-500">{subtitle}</p>}
      {bills.length === 0 ? (
        <EmptyState title={emptyTitle} />
      ) : (
        <ul className="mt-3 divide-y divide-navy-100">
          {bills.map((bill) => (
            <li key={bill.id} className="flex items-center gap-3 py-2.5 text-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-navy-900">{bill.name}</p>
                <p className="flex flex-wrap items-center gap-1.5 text-xs text-navy-500">
                  Due {formatDate(bill.dueDate)}
                  <Badge tone={BILL_STATUS_TONE[bill.displayStatus]}>{BILL_STATUS_LABELS[bill.displayStatus]}</Badge>
                </p>
              </div>
              <span className="shrink-0 font-medium text-navy-900">{formatCurrency(bill.amount)}</span>
              <button
                type="button"
                onClick={() => onPay(bill)}
                aria-label={`Mark ${bill.name} as paid`}
                title="Mark as paid"
                className="rounded p-1.5 text-navy-400 hover:bg-emerald-50 hover:text-emerald-600"
              >
                <CheckCircle2 className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// payments: bill payment transactions.
export function RecentPayments({ payments }) {
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-navy-900">Recently Paid</h2>
      <p className="text-sm text-navy-500">Latest bill payments</p>
      {payments.length === 0 ? (
        <EmptyState title="No bills paid yet" />
      ) : (
        <ul className="mt-3 divide-y divide-navy-100">
          {payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium text-navy-900">{p.title}</p>
                <p className="text-xs text-navy-500">Paid {formatDate(p.date)}</p>
              </div>
              <span className="shrink-0 font-medium text-navy-900">{formatCurrency(p.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
