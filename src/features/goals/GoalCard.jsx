import { CalendarClock } from 'lucide-react'
import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import ProgressBar from '../../components/ui/ProgressBar'
import { GOAL_CATEGORIES, GOAL_PRIORITIES } from '../../models/goal'
import { formatCurrency, formatDate } from '../../utils/finance'
import { GOAL_HEALTH, GOAL_HEALTH_LABELS, GOAL_HEALTH_TONE } from '../../utils/goals'
import { GOAL_CATEGORY_ICONS } from './goalIcons'

const BAR_TONE = { AT_RISK: 'danger', PAUSED: 'warning' }

function Stat({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-navy-500">{label}</dt>
      <dd className="truncate text-sm font-semibold text-navy-900">{value}</dd>
    </div>
  )
}

export default function GoalCard({ progress }) {
  const { goal, saved, remaining, percent, requiredMonthly, estimatedCompletion, health } = progress
  const Icon = GOAL_CATEGORY_ICONS[goal.category]
  const finished = health === GOAL_HEALTH.COMPLETED

  return (
    <article className="card p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-navy-900">
            <Link to={`/goals/${goal.id}`} className="hover:text-emerald-700 hover:underline">{goal.name}</Link>
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge tone={GOAL_HEALTH_TONE[health]}>{GOAL_HEALTH_LABELS[health]}</Badge>
            <Badge>{GOAL_PRIORITIES[goal.priority]} priority</Badge>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-sm">
          <span className="text-navy-500">{formatCurrency(saved)} of {formatCurrency(goal.targetAmount)}</span>
          <span className="font-semibold text-navy-900">{Math.round(percent)}%</span>
        </div>
        <ProgressBar percent={percent} tone={BAR_TONE[health] ?? 'success'} label={`${goal.name} progress`} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Stat label="Remaining" value={formatCurrency(remaining)} />
        <Stat label="Target date" value={formatDate(goal.targetDate)} />
        {!finished && <Stat label="Needed per month" value={formatCurrency(requiredMonthly)} />}
        {!finished && (
          <Stat label="Estimated finish" value={estimatedCompletion ? formatDate(estimatedCompletion) : 'Not enough history'} />
        )}
      </dl>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-navy-500">
        <CalendarClock className="h-3.5 w-3.5" /> {GOAL_CATEGORIES[goal.category]}
      </p>
    </article>
  )
}
