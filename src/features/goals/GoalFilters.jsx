import { Search } from 'lucide-react'
import { GOAL_PRIORITIES, GOAL_STATUS } from '../../models/goal'
import { GOAL_SORT_OPTIONS } from '../../utils/goals'

const controlClass = 'rounded-lg border border-navy-200 bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500'

export default function GoalFilters({ filters, onChange }) {
  const set = (name) => (event) => onChange({ ...filters, [name]: event.target.value })

  return (
    <div className="mb-4 flex flex-wrap gap-3">
      <div className="relative min-w-52 flex-1">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-navy-400" />
        <input type="search" value={filters.search} onChange={set('search')} placeholder="Search goals..." aria-label="Search goals" className={`${controlClass} w-full pl-9`} />
      </div>
      <select aria-label="Filter by status" value={filters.status} onChange={set('status')} className={controlClass}>
        <option value="ALL">All statuses</option>
        {Object.keys(GOAL_STATUS).map((s) => (
          <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
        ))}
      </select>
      <select aria-label="Filter by priority" value={filters.priority} onChange={set('priority')} className={controlClass}>
        <option value="ALL">All priorities</option>
        {Object.entries(GOAL_PRIORITIES).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
      <select aria-label="Sort goals" value={filters.sort} onChange={set('sort')} className={controlClass}>
        {GOAL_SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  )
}
