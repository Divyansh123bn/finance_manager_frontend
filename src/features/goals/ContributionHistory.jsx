import { ArrowDownCircle, ArrowUpCircle, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '../../components/ui/StateViews'
import { CONTRIBUTION_TYPES } from '../../models/goal'
import { formatCurrency, formatDate } from '../../utils/finance'
import { sortLedger } from '../../utils/goals'

const TABS = [
  { value: 'ALL', label: 'All' },
  { value: CONTRIBUTION_TYPES.CONTRIBUTION, label: 'Contributions' },
  { value: CONTRIBUTION_TYPES.WITHDRAWAL, label: 'Withdrawals' },
]

export default function ContributionHistory({ entries, accountById, onEdit, onDelete }) {
  const [tab, setTab] = useState('ALL')
  const visible = sortLedger(entries).reverse().filter((e) => tab === 'ALL' || e.type === tab)

  return (
    <section className="card">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-3">
        <h2 className="font-semibold text-navy-900">History</h2>
        <div role="tablist" aria-label="Entry type" className="grid grid-cols-3 gap-1 rounded-lg bg-navy-100 p-1">
          {TABS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={`rounded-md px-3 py-1 text-xs font-medium ${tab === value ? 'bg-surface text-navy-900 shadow-sm' : 'text-navy-500'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState title="Nothing here yet" description="Contributions and withdrawals will appear here." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-100 text-navy-500">
              <tr>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="hidden px-5 py-3 font-medium sm:table-cell">Account</th>
                <th className="hidden px-5 py-3 font-medium md:table-cell">Notes</th>
                <th className="px-5 py-3 text-right font-medium">Amount</th>
                <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {visible.map((e) => {
                const isContribution = e.type === CONTRIBUTION_TYPES.CONTRIBUTION
                const Icon = isContribution ? ArrowUpCircle : ArrowDownCircle
                return (
                  <tr key={e.id}>
                    <td className="whitespace-nowrap px-5 py-3">{formatDate(e.date)}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center gap-1.5 ${isContribution ? 'text-emerald-600' : 'text-red-600'}`}>
                        <Icon className="h-4 w-4" /> {isContribution ? 'Contribution' : 'Withdrawal'}
                      </span>
                    </td>
                    <td className="hidden px-5 py-3 sm:table-cell">{e.accountId ? accountById.get(e.accountId)?.name ?? 'Unknown' : '—'}</td>
                    <td className="hidden max-w-xs truncate px-5 py-3 text-navy-600 md:table-cell">{e.notes || '—'}</td>
                    <td className={`whitespace-nowrap px-5 py-3 text-right font-medium ${isContribution ? 'text-emerald-600' : 'text-red-600'}`}>
                      {isContribution ? '+' : '-'}
                      {formatCurrency(e.amount)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      <button type="button" onClick={() => onEdit(e)} aria-label="Edit entry" className="rounded p-1.5 text-navy-400 hover:bg-navy-100 hover:text-navy-700">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => onDelete(e)} aria-label="Delete entry" className="rounded p-1.5 text-navy-400 hover:bg-red-50 hover:text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
