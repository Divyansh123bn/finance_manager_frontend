import { ArrowLeft, CheckCircle2, MinusCircle, Pause, Pencil, Play, PlusCircle, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Modal from '../../components/ui/Modal'
import ProgressBar from '../../components/ui/ProgressBar'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews'
import { CONTRIBUTION_TYPES, GOAL_CATEGORIES, GOAL_PRIORITIES, GOAL_STATUS } from '../../models/goal'
import { getErrorMessage } from '../../services/apiClient'
import { formatCurrency, formatDate } from '../../utils/finance'
import { entriesForGoal, GOAL_HEALTH, GOAL_HEALTH_LABELS, GOAL_HEALTH_TONE, sortLedger } from '../../utils/goals'
import ContributionForm from './ContributionForm'
import ContributionHistory from './ContributionHistory'
import GoalForm from './GoalForm'
import { GOAL_CATEGORY_ICONS } from './goalIcons'
import { useGoals } from './useGoals'

function Fact({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-navy-500">{label}</dt>
      <dd className="truncate text-sm font-semibold text-navy-900">{value}</dd>
    </div>
  )
}

const actionButton = 'inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-surface px-3 py-2 text-sm font-medium text-navy-800 hover:bg-navy-50 disabled:opacity-50'

export default function GoalDetailsPage() {
  const { goalId } = useParams()
  const navigate = useNavigate()
  const g = useGoals()
  // dialog: { kind: 'goal' | 'entry' | 'deleteEntry' | 'deleteGoal', type?, entry? }
  const [dialog, setDialog] = useState(null)
  const [actionError, setActionError] = useState(null)
  const close = () => setDialog(null)

  if (g.loading) return <LoadingState label="Loading goal..." />
  if (g.error) return <ErrorState message={g.error} onRetry={g.reload} />

  const progress = g.progress.find((p) => p.goal.id === goalId)
  if (!progress) {
    return (
      <div className="card">
        <EmptyState
          title="Goal not found"
          description="It may have been deleted."
          action={<Link to="/goals" className="mt-2 text-sm font-medium text-emerald-700 hover:underline">Back to goals</Link>}
        />
      </div>
    )
  }

  const { goal, saved, remaining, percent, contributed, withdrawn, requiredMonthly, estimatedCompletion, health } = progress
  const entries = entriesForGoal(g.entries, goal.id)
  const recent = sortLedger(entries).reverse().slice(0, 5)
  const Icon = GOAL_CATEGORY_ICONS[goal.category]
  const isActive = goal.status === GOAL_STATUS.ACTIVE
  const isCompleted = goal.status === GOAL_STATUS.COMPLETED

  const changeStatus = async (status) => {
    setActionError(null)
    try {
      await g.setStatus(goal.id, status)
    } catch (err) {
      setActionError(getErrorMessage(err))
    }
  }

  return (
    <>
      <Link to="/goals" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> All goals
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Icon className="h-6 w-6" /></span>
          <div>
            <h1 className="text-2xl font-semibold text-navy-900">{goal.name}</h1>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <Badge tone={GOAL_HEALTH_TONE[health]}>{GOAL_HEALTH_LABELS[health]}</Badge>
              <Badge>{GOAL_CATEGORIES[goal.category]}</Badge>
              <Badge>{GOAL_PRIORITIES[goal.priority]} priority</Badge>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setDialog({ kind: 'entry', type: CONTRIBUTION_TYPES.CONTRIBUTION })} disabled={!isActive} title={isActive ? undefined : 'Only active goals can receive money'} className="btn-primary">
            <PlusCircle className="h-4 w-4" /> Add money
          </button>
          <button type="button" onClick={() => setDialog({ kind: 'entry', type: CONTRIBUTION_TYPES.WITHDRAWAL })} disabled={saved <= 0} className={actionButton}>
            <MinusCircle className="h-4 w-4" /> Withdraw
          </button>
        </div>
      </div>

      {actionError && <p role="alert" className="mb-4 text-sm text-red-600">{actionError}</p>}

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs text-navy-500">Saved</p>
              <p className="text-3xl font-semibold text-navy-900">{formatCurrency(saved)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-navy-500">Target</p>
              <p className="text-xl font-semibold text-navy-900">{formatCurrency(goal.targetAmount)}</p>
            </div>
          </div>
          <div className="mt-4">
            <ProgressBar percent={percent} tone={health === GOAL_HEALTH.AT_RISK ? 'danger' : health === GOAL_HEALTH.PAUSED ? 'warning' : 'success'} label="Goal progress" />
            <p className="mt-1.5 text-sm text-navy-500">{Math.round(percent)}% complete</p>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Fact label="Remaining" value={formatCurrency(remaining)} />
            <Fact label="Target date" value={formatDate(goal.targetDate)} />
            <Fact label="Needed per month" value={isCompleted ? '—' : formatCurrency(requiredMonthly)} />
            <Fact label="Estimated finish" value={isCompleted ? 'Done' : estimatedCompletion ? formatDate(estimatedCompletion) : 'Not enough history'} />
            <Fact label="Total contributed" value={formatCurrency(contributed)} />
            <Fact label="Total withdrawn" value={formatCurrency(withdrawn)} />
            <Fact label="Linked account" value={goal.accountId ? g.accountById.get(goal.accountId)?.name ?? 'Unknown' : 'None'} />
            <Fact label="Created" value={formatDate(goal.createdAt.slice(0, 10))} />
          </dl>
          {goal.description && <p className="mt-5 text-sm text-navy-600">{goal.description}</p>}
          {!progress.hasEnoughHistory && !isCompleted && (
            <p className="mt-4 rounded-lg bg-navy-50 px-3 py-2 text-xs text-navy-600">
              The completion estimate needs at least two contributions in the last 90 days.
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-2 border-t border-navy-100 pt-4">
            <button type="button" onClick={() => setDialog({ kind: 'goal' })} className={actionButton}><Pencil className="h-4 w-4" /> Edit</button>
            {isActive && <button type="button" onClick={() => changeStatus(GOAL_STATUS.PAUSED)} className={actionButton}><Pause className="h-4 w-4" /> Pause</button>}
            {goal.status === GOAL_STATUS.PAUSED && <button type="button" onClick={() => changeStatus(GOAL_STATUS.ACTIVE)} className={actionButton}><Play className="h-4 w-4" /> Resume</button>}
            {!isCompleted && <button type="button" onClick={() => changeStatus(GOAL_STATUS.COMPLETED)} className={actionButton}><CheckCircle2 className="h-4 w-4" /> Mark completed</button>}
            {isCompleted && <button type="button" onClick={() => changeStatus(GOAL_STATUS.ACTIVE)} className={actionButton}><RotateCcw className="h-4 w-4" /> Reopen</button>}
            <button type="button" onClick={() => setDialog({ kind: 'deleteGoal' })} className={`${actionButton} ml-auto text-red-600 hover:bg-red-50`}><Trash2 className="h-4 w-4" /> Delete</button>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold text-navy-900">Recent Activity</h2>
          {recent.length === 0 ? (
            <EmptyState title="No activity yet" />
          ) : (
            <ul className="mt-3 divide-y divide-navy-100">
              {recent.map((e) => {
                const isContribution = e.type === CONTRIBUTION_TYPES.CONTRIBUTION
                return (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-navy-900">{isContribution ? 'Contribution' : 'Withdrawal'}</p>
                      <p className="truncate text-xs text-navy-500">{formatDate(e.date)}{e.notes && ` · ${e.notes}`}</p>
                    </div>
                    <span className={`shrink-0 font-medium ${isContribution ? 'text-emerald-600' : 'text-red-600'}`}>
                      {isContribution ? '+' : '-'}{formatCurrency(e.amount)}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-6">
        <ContributionHistory
          entries={entries}
          accountById={g.accountById}
          onEdit={(entry) => setDialog({ kind: 'entry', type: entry.type, entry })}
          onDelete={(entry) => setDialog({ kind: 'deleteEntry', entry })}
        />
      </div>

      {dialog?.kind === 'goal' && (
        <Modal title="Edit goal" onClose={close}>
          <GoalForm
            goal={goal}
            accounts={g.accounts}
            onSubmit={async (payload) => {
              await g.updateGoal(goal.id, payload)
              close()
            }}
            onCancel={close}
          />
        </Modal>
      )}
      {dialog?.kind === 'entry' && (
        <Modal title={`${dialog.entry ? 'Edit' : 'New'} ${dialog.type === CONTRIBUTION_TYPES.WITHDRAWAL ? 'withdrawal' : 'contribution'}`} onClose={close}>
          <ContributionForm
            type={dialog.type}
            goal={goal}
            entry={dialog.entry}
            accounts={g.accounts}
            onSubmit={async (payload, requestId) => {
              await g.saveEntry(goal.id, payload, { existing: dialog.entry ?? null, requestId })
              close()
            }}
            onCancel={close}
          />
        </Modal>
      )}
      {dialog?.kind === 'deleteEntry' && (
        <ConfirmDialog
          title="Delete entry"
          message={`Delete this ${dialog.entry.type === CONTRIBUTION_TYPES.WITHDRAWAL ? 'withdrawal' : 'contribution'} of ${formatCurrency(dialog.entry.amount)}? The goal${dialog.entry.accountId ? ' and the linked account balance are' : ' balance is'} recalculated.`}
          onConfirm={async () => {
            await g.removeEntry(goal.id, dialog.entry.id)
            close()
          }}
          onCancel={close}
        />
      )}
      {dialog?.kind === 'deleteGoal' && (
        <ConfirmDialog
          title="Delete goal"
          message={`Delete "${goal.name}" and all ${entries.length} of its entries? Money moved from linked accounts is returned to them. This cannot be undone.`}
          onConfirm={async () => {
            await g.removeGoal(goal.id)
            navigate('/goals')
          }}
          onCancel={close}
        />
      )}
    </>
  )
}
