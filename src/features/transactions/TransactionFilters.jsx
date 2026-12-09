import { Search, X } from 'lucide-react'
import { TRANSACTION_TYPE_LABELS } from '../../models/transaction'
import { ALL, SORT_OPTIONS } from './filterTransactions'

const controlClass =
  'w-full rounded-lg border border-navy-200 bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500'

function Control({ label, children }) {
  return (
    <label className="block text-xs font-medium text-navy-500">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  )
}

export default function TransactionFilters({ filters, onChange, onClear, canClear, categories, accounts }) {
  const bind = (name) => ({ value: filters[name], onChange: (event) => onChange(name, event.target.value) })
  const visibleCategories = filters.type === ALL ? categories : categories.filter((c) => c.type === filters.type)

  return (
    <div className="card mb-4 p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Control label="Search by title">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-navy-400" />
              <input type="search" placeholder="Search transactions..." {...bind('search')} className={`${controlClass} pl-9`} />
            </div>
          </Control>
        </div>
        <Control label="Type">
          <select {...bind('type')} className={controlClass}>
            <option value={ALL}>All types</option>
            {Object.entries(TRANSACTION_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </Control>
        <Control label="Sort by">
          <select {...bind('sort')} className={controlClass}>
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </Control>
        <Control label="Category">
          <select {...bind('categoryId')} className={controlClass}>
            <option value={ALL}>All categories</option>
            {visibleCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Control>
        <Control label="Account">
          <select {...bind('accountId')} className={controlClass}>
            <option value={ALL}>All accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </Control>
        <Control label="From date">
          <input type="date" max={filters.dateTo || undefined} {...bind('dateFrom')} className={controlClass} />
        </Control>
        <Control label="To date">
          <input type="date" min={filters.dateFrom || undefined} {...bind('dateTo')} className={controlClass} />
        </Control>
      </div>
      {canClear && (
        <button type="button" onClick={onClear} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline">
          <X className="h-4 w-4" /> Clear all filters
        </button>
      )}
    </div>
  )
}
