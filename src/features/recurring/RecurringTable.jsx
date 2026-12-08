import { ArrowDownCircle, ArrowUpCircle, History, Pause, Pencil, Play, Trash2 } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import { RECURRING_FREQUENCY_LABELS } from '../../models/recurring'
import { formatCurrency, formatDate } from '../../utils/finance'
import { RECURRING_STATUS } from '../../utils/recurrence'

const STATUS_TONE = { ACTIVE: 'success', PAUSED: 'warning', COMPLETED: 'neutral' }

function ActionButton({ label, onClick, danger, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`rounded p-1.5 text-navy-400 ${danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-navy-100 hover:text-navy-700'}`}
    >
      {children}
    </button>
  )
}

export default function RecurringTable({ items, categoryById, accountById, onEdit, onDelete, onTogglePause, onHistory }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-navy-100 text-navy-500">
          <tr>
            <th className="px-4 py-3 font-medium">Title</th>
            <th className="hidden px-4 py-3 font-medium md:table-cell">Category</th>
            <th className="hidden px-4 py-3 font-medium lg:table-cell">Account</th>
            <th className="hidden px-4 py-3 font-medium sm:table-cell">Frequency</th>
            <th className="hidden px-4 py-3 font-medium sm:table-cell">Next due</th>
            <th className="px-4 py-3 text-right font-medium">Amount</th>
            <th className="hidden px-4 py-3 font-medium sm:table-cell">Status</th>
            <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-100">
          {items.map((r) => {
            const isIncome = r.type === 'INCOME'
            const TypeIcon = isIncome ? ArrowUpCircle : ArrowDownCircle
            const accountUnavailable = !accountById.get(r.accountId)?.isActive
            return (
              <tr key={r.id} className="hover:bg-navy-50/60">
                <td className="px-4 py-3">
                  <p className="flex items-center gap-2 font-medium text-navy-900">
                    <TypeIcon className={`h-4 w-4 shrink-0 ${isIncome ? 'text-emerald-600' : 'text-red-600'}`} />
                    {r.title}
                  </p>
                  <p className="text-xs text-navy-500 sm:hidden">
                    {RECURRING_FREQUENCY_LABELS[r.frequency]} · {r.nextDueDate ? formatDate(r.nextDueDate) : r.status.toLowerCase()}
                  </p>
                  {accountUnavailable && r.status === RECURRING_STATUS.ACTIVE && (
                    <p className="text-xs text-amber-700">Account unavailable: nothing will be generated</p>
                  )}
                </td>
                <td className="hidden px-4 py-3 md:table-cell">{categoryById.get(r.categoryId)?.name ?? 'Uncategorized'}</td>
                <td className="hidden px-4 py-3 lg:table-cell">{accountById.get(r.accountId)?.name ?? 'Unknown'}</td>
                <td className="hidden px-4 py-3 sm:table-cell">{RECURRING_FREQUENCY_LABELS[r.frequency]}</td>
                <td className="hidden whitespace-nowrap px-4 py-3 sm:table-cell">{r.nextDueDate ? formatDate(r.nextDueDate) : '—'}</td>
                <td className={`whitespace-nowrap px-4 py-3 text-right font-medium ${isIncome ? 'text-emerald-600' : 'text-red-600'}`}>
                  {isIncome ? '+' : '-'}
                  {formatCurrency(r.amount)}
                </td>
                <td className="hidden px-4 py-3 sm:table-cell">
                  <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {r.status !== RECURRING_STATUS.COMPLETED && (
                    <ActionButton
                      label={r.status === RECURRING_STATUS.PAUSED ? `Resume ${r.title}` : `Pause ${r.title}`}
                      onClick={() => onTogglePause(r)}
                    >
                      {r.status === RECURRING_STATUS.PAUSED ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                    </ActionButton>
                  )}
                  <ActionButton label={`History of ${r.title}`} onClick={() => onHistory(r)}><History className="h-4 w-4" /></ActionButton>
                  <ActionButton label={`Edit ${r.title}`} onClick={() => onEdit(r)}><Pencil className="h-4 w-4" /></ActionButton>
                  <ActionButton label={`Delete ${r.title}`} onClick={() => onDelete(r)} danger><Trash2 className="h-4 w-4" /></ActionButton>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
