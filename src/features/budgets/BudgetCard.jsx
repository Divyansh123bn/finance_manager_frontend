import { AlertTriangle, Pencil, Trash2 } from 'lucide-react'
import ProgressBar from '../../components/ui/ProgressBar'
import { useSettings } from '../../settings/SettingsContext'
import { BUDGET_STATUS_TONE, getBudgetAlert } from '../../utils/budgets'
import { formatCurrency } from '../../utils/finance'
import { CATEGORY_ICONS, DEFAULT_CATEGORY_ICON } from './categoryIcons'

const alertText = { success: '', warning: 'text-amber-700', danger: 'text-red-600' }

function Stat({ label, value, emphasis }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-navy-500">{label}</dt>
      <dd className={`truncate text-sm font-semibold ${emphasis ?? 'text-navy-900'}`}>{value}</dd>
    </div>
  )
}

export default function BudgetCard({ progress, category, onEdit, onDelete }) {
  const { budget, spent, remaining, percent, status } = progress
  const tone = BUDGET_STATUS_TONE[status]
  const alert = useSettings().settings.notifications.budgetWarnings ? getBudgetAlert(progress) : null
  const Icon = CATEGORY_ICONS[budget.categoryId] ?? DEFAULT_CATEGORY_ICON
  const categoryName = category?.name ?? 'Unknown category'
  const color = category?.color ?? '#94a3b8'

  return (
    <article className="card p-5">
      <div className="flex items-start gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${color}22`, color }}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-navy-900">{categoryName}</h3>
          <p className="truncate text-sm text-navy-500">{budget.name}</p>
        </div>
        <div className="flex shrink-0">
          <button type="button" onClick={() => onEdit(budget)} aria-label={`Edit ${budget.name}`} className="rounded p-1.5 text-navy-400 hover:bg-navy-100 hover:text-navy-700">
            <Pencil className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => onDelete(budget)} aria-label={`Delete ${budget.name}`} className="rounded p-1.5 text-navy-400 hover:bg-red-50 hover:text-red-600">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-sm">
          <span className="text-navy-500">Utilized</span>
          <span className="font-semibold text-navy-900">{Math.round(percent)}%</span>
        </div>
        <ProgressBar percent={percent} tone={tone} label={`${categoryName} budget used`} />
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-3">
        <Stat label="Allocated" value={formatCurrency(budget.amount)} />
        <Stat label="Spent" value={formatCurrency(spent)} />
        <Stat
          label={remaining < 0 ? 'Over by' : 'Remaining'}
          value={formatCurrency(Math.abs(remaining))}
          emphasis={remaining < 0 ? 'text-red-600' : 'text-emerald-600'}
        />
      </dl>

      {alert && (
        <p className={`mt-4 flex items-center gap-1.5 text-xs font-medium ${alertText[tone]}`}>
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {alert}
        </p>
      )}
    </article>
  )
}
