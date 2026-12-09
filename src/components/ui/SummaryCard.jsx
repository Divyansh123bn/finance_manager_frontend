import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { formatCurrency } from '../../utils/finance'

function TrendIndicator({ change, positiveIsGood }) {
  if (change === null) return <span className="text-xs text-navy-400">No previous data</span>

  const rounded = Math.round(Math.abs(change) * 10) / 10
  if (rounded === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-navy-500">
        <Minus className="h-3.5 w-3.5" /> No change
      </span>
    )
  }

  const isGood = change > 0 === positiveIsGood
  const Arrow = change > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${isGood ? 'text-emerald-600' : 'text-red-600'}`}>
      <Arrow className="h-3.5 w-3.5" />
      {rounded}%
      <span className="font-normal text-navy-400">vs last month</span>
    </span>
  )
}

// Pass `change` (a % or null) for a trend line, or `hint` for plain helper text.
export default function SummaryCard({
  label,
  value,
  change,
  hint,
  icon: Icon,
  positiveIsGood = true,
  formatValue = formatCurrency,
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-navy-500">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 truncate text-2xl font-semibold text-navy-900">{formatValue(value)}</p>
      <div className="mt-2">
        {change === undefined ? (
          <span className="text-xs text-navy-400">{hint}</span>
        ) : (
          <TrendIndicator change={change} positiveIsGood={positiveIsGood} />
        )}
      </div>
    </div>
  )
}
