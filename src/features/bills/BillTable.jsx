import { CheckCircle2, Pencil, Trash2 } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import { BILL_FREQUENCY_LABELS } from '../../models/bill'
import { BILL_STATUS, BILL_STATUS_LABELS, BILL_STATUS_TONE } from '../../utils/bills'
import { formatCurrency, formatDate } from '../../utils/finance'

const iconButton = 'rounded p-1.5 text-navy-400'

export default function BillTable({ bills, categoryById, accountById, onPay, onEdit, onDelete }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-navy-100 text-navy-500">
          <tr>
            <th className="px-4 py-3 font-medium">Bill</th>
            <th className="hidden px-4 py-3 font-medium md:table-cell">Category</th>
            <th className="hidden px-4 py-3 font-medium lg:table-cell">Account</th>
            <th className="hidden px-4 py-3 font-medium sm:table-cell">Due date</th>
            <th className="hidden px-4 py-3 font-medium md:table-cell">Frequency</th>
            <th className="px-4 py-3 text-right font-medium">Amount</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-100">
          {bills.map((bill) => {
            const paid = bill.displayStatus === BILL_STATUS.PAID
            return (
              <tr key={bill.id} className={`hover:bg-navy-50/60 ${bill.displayStatus === BILL_STATUS.OVERDUE ? 'bg-red-50/40' : ''}`}>
                <td className="px-4 py-3">
                  <p className="font-medium text-navy-900">{bill.name}</p>
                  <p className="text-xs text-navy-500 sm:hidden">Due {formatDate(bill.dueDate)}</p>
                  {bill.notes && <p className="hidden max-w-xs truncate text-xs text-navy-500 sm:block">{bill.notes}</p>}
                </td>
                <td className="hidden px-4 py-3 md:table-cell">{categoryById.get(bill.categoryId)?.name ?? 'Uncategorized'}</td>
                <td className="hidden px-4 py-3 lg:table-cell">{accountById.get(bill.accountId)?.name ?? 'Unknown'}</td>
                <td className="hidden whitespace-nowrap px-4 py-3 sm:table-cell">{formatDate(bill.dueDate)}</td>
                <td className="hidden px-4 py-3 md:table-cell">{BILL_FREQUENCY_LABELS[bill.frequency]}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium">{formatCurrency(bill.amount)}</td>
                <td className="px-4 py-3">
                  <Badge tone={BILL_STATUS_TONE[bill.displayStatus]}>{BILL_STATUS_LABELS[bill.displayStatus]}</Badge>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {!paid && (
                    <button type="button" onClick={() => onPay(bill)} aria-label={`Mark ${bill.name} as paid`} title="Mark as paid" className={`${iconButton} hover:bg-emerald-50 hover:text-emerald-600`}>
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                  )}
                  {!paid && (
                    <button type="button" onClick={() => onEdit(bill)} aria-label={`Edit ${bill.name}`} className={`${iconButton} hover:bg-navy-100 hover:text-navy-700`}>
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                  <button type="button" onClick={() => onDelete(bill)} aria-label={`Delete ${bill.name}`} className={`${iconButton} hover:bg-red-50 hover:text-red-600`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
