import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews'
import { filterGoals } from '../../utils/goals'
import GoalCard from './GoalCard'
import GoalFilters from './GoalFilters'
import GoalForm from './GoalForm'
import GoalInsights from './GoalInsights'
import GoalSummaryCards from './GoalSummaryCards'
import { useGoals } from './useGoals'

const INITIAL_FILTERS = { search: '', status: 'ALL', priority: 'ALL', sort: 'closest' }

export default function SavingsGoalsPage() {
  const g = useGoals()
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [formOpen, setFormOpen] = useState(false)
  const visible = useMemo(() => filterGoals(g.progress, filters), [g.progress, filters])

  let content
  if (g.loading) content = <LoadingState label="Loading goals..." />
  else if (g.error) content = <ErrorState message={g.error} onRetry={g.reload} />
  else if (g.goals.length === 0) {
    content = (
      <div className="card">
        <EmptyState
          title="No goals yet"
          description="Set a goal such as an emergency fund or a vacation and track your progress."
          action={
            <button type="button" onClick={() => setFormOpen(true)} className="btn-primary mt-2">
              <Plus className="h-4 w-4" /> Add goal
            </button>
          }
        />
      </div>
    )
  } else {
    content = (
      <div className="space-y-6">
        <GoalSummaryCards summary={g.summary} />
        <div>
          <GoalFilters filters={filters} onChange={setFilters} />
          {visible.length === 0 ? (
            <div className="card">
              <EmptyState
                title="No matching goals"
                description="Try a different search or filter."
                action={<button type="button" onClick={() => setFilters(INITIAL_FILTERS)} className="mt-2 text-sm font-medium text-emerald-700 hover:underline">Clear filters</button>}
              />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((progress) => (
                <GoalCard key={progress.goal.id} progress={progress} />
              ))}
            </div>
          )}
        </div>
        <GoalInsights insights={g.insights} summary={g.summary} trend={g.trend} />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Financial Goals"
        description="Save toward what matters and track your progress"
        action={
          <button type="button" onClick={() => setFormOpen(true)} disabled={g.loading || Boolean(g.error)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add goal
          </button>
        }
      />
      {content}

      {formOpen && (
        <Modal title="Add goal" onClose={() => setFormOpen(false)}>
          <GoalForm
            accounts={g.accounts}
            onSubmit={async (payload, initialAmount) => {
              await g.createGoal(payload, initialAmount)
              setFormOpen(false)
            }}
            onCancel={() => setFormOpen(false)}
          />
        </Modal>
      )}
    </>
  )
}
