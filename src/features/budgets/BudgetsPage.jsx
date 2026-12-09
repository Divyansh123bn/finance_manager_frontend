import { appNow } from '../../utils/finance'
import { AlertTriangle, Plus } from 'lucide-react'
import { useState } from 'react'
import { useSettings } from '../../settings/SettingsContext'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews'
import {
  BUDGET_PERIOD_LABELS,
  BUDGET_PERIODS,
  getYearOptions,
  MONTH_NAMES,
} from '../../models/budget'
import BudgetCard from './BudgetCard'
import BudgetChart from './BudgetChart'
import BudgetForm from './BudgetForm'
import BudgetSummaryCards from './BudgetSummaryCards'
import { useBudgets } from './useBudgets'

const selectClass =
  'rounded-lg border border-navy-200 bg-surface px-3 py-2 text-sm font-medium text-navy-800 focus:outline-none focus:ring-2 focus:ring-emerald-500'

function getCurrentView() {
  const now = appNow()
  return { period: BUDGET_PERIODS.MONTHLY, month: now.getMonth() + 1, year: now.getFullYear() }
}

function AlertBanner({ summary }) {
  const { budgetWarnings } = useSettings().settings.notifications
  if (!budgetWarnings || (summary.overCount === 0 && summary.warningCount === 0)) return null
  const parts = []
  if (summary.overCount > 0) parts.push(`${summary.overCount} over budget`)
  if (summary.warningCount > 0) parts.push(`${summary.warningCount} approaching the limit`)

  return (
    <p
      role="status"
      className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium ${
        summary.overCount > 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
      }`}
    >
      <AlertTriangle className="h-4 w-4 shrink-0" />
      {parts.join(' · ')}
    </p>
  )
}

export default function BudgetsPage() {
  const [view, setView] = useState(getCurrentView)
  const b = useBudgets(view)
  // dialog: { kind: 'form' | 'delete', target? }
  const [dialog, setDialog] = useState(null)
  const close = () => setDialog(null)

  const setViewField = (name, value) => setView((prev) => ({ ...prev, [name]: value }))
  const isMonthly = view.period === BUDGET_PERIODS.MONTHLY
  const periodLabel = isMonthly ? `${MONTH_NAMES[view.month - 1]} ${view.year}` : String(view.year)

  const chartData = b.progress.map((p) => ({
    name: b.categoryById.get(p.budget.categoryId)?.name ?? 'Unknown',
    budget: p.budget.amount,
    spent: p.spent,
  }))

  let content
  if (b.loading) content = <LoadingState label="Loading budgets..." />
  else if (b.error) content = <ErrorState message={b.error} onRetry={b.reload} />
  else if (b.progress.length === 0) {
    content = (
      <div className="card">
        <EmptyState
          title={`No ${BUDGET_PERIOD_LABELS[view.period].toLowerCase()} budgets for ${periodLabel}`}
          description="Create a budget to start tracking spending against a limit."
          action={
            <button type="button" onClick={() => setDialog({ kind: 'form' })} className="btn-primary mt-2">
              <Plus className="h-4 w-4" /> Add budget
            </button>
          }
        />
      </div>
    )
  } else {
    content = (
      <div className="space-y-6">
        <AlertBanner summary={b.summary} />
        <BudgetSummaryCards summary={b.summary} />
        <BudgetChart data={chartData} />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {b.progress.map((progress) => (
            <BudgetCard
              key={progress.budget.id}
              progress={progress}
              category={b.categoryById.get(progress.budget.categoryId)}
              onEdit={(target) => setDialog({ kind: 'form', target })}
              onDelete={(target) => setDialog({ kind: 'delete', target })}
            />
          ))}
        </div>
      </div>
    )
  }

  const target = dialog?.target

  return (
    <>
      <PageHeader
        title="Budgets"
        description="Set spending limits and track them against your transactions"
        action={
          <button type="button" onClick={() => setDialog({ kind: 'form' })} disabled={b.loading || Boolean(b.error)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add budget
          </button>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="Budget period" className="grid grid-cols-2 gap-1 rounded-lg bg-navy-100 p-1">
          {Object.entries(BUDGET_PERIOD_LABELS).map(([period, label]) => (
            <button
              key={period}
              type="button"
              role="radio"
              aria-checked={view.period === period}
              onClick={() => setViewField('period', period)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium ${view.period === period ? 'bg-surface text-navy-900 shadow-sm' : 'text-navy-500'}`}
            >
              {label}
            </button>
          ))}
        </div>
        {isMonthly && (
          <select aria-label="Month" value={view.month} onChange={(e) => setViewField('month', Number(e.target.value))} className={selectClass}>
            {MONTH_NAMES.map((name, index) => (
              <option key={name} value={index + 1}>{name}</option>
            ))}
          </select>
        )}
        <select aria-label="Year" value={view.year} onChange={(e) => setViewField('year', Number(e.target.value))} className={selectClass}>
          {getYearOptions(view.year).map((year) => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
      </div>

      {content}

      {dialog?.kind === 'form' && (
        <Modal title={target ? 'Edit budget' : 'Add budget'} onClose={close}>
          <BudgetForm
            budget={target ?? null}
            budgets={b.budgets}
            expenseCategories={b.expenseCategories}
            defaults={view}
            onSubmit={async (payload) => {
              await b.save(payload, target?.id)
              close()
            }}
            onCancel={close}
          />
        </Modal>
      )}

      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete budget"
          message={`Delete "${target.name}"? Your transactions are not affected.`}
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
