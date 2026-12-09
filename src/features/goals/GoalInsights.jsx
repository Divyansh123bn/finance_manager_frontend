import { Link } from 'react-router-dom'
import { useChartTheme } from '../../hooks/useChartTheme'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '../../components/ui/StateViews'
import { useSettings } from '../../settings/SettingsContext'
import { formatCompactCurrency, formatCurrency } from '../../utils/finance'

function InsightList({ title, subtitle, items, emptyTitle, render }) {
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-navy-900">{title}</h2>
      <p className="mb-3 text-sm text-navy-500">{subtitle}</p>
      {items.length === 0 ? (
        <EmptyState title={emptyTitle} />
      ) : (
        <ul className="divide-y divide-navy-100">
          {items.map((item) => (
            <li key={item.goal.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <Link to={`/goals/${item.goal.id}`} className="min-w-0 flex-1 truncate font-medium text-navy-900 hover:text-emerald-700 hover:underline">
                {item.goal.name}
              </Link>
              <span className="shrink-0 text-navy-600">{render(item)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// insights: { closest, needMore, completed }; trend: [{ month, contributed, withdrawn }]
export default function GoalInsights({ insights, summary, trend }) {
  const { goalReminders } = useSettings().settings.notifications
  const chart = useChartTheme()
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-3">
        <InsightList
          title="Closest to Completion"
          subtitle="Active goals with the most progress"
          items={insights.closest}
          emptyTitle="No active goals"
          render={(p) => `${Math.round(p.percent)}% · ${formatCurrency(p.remaining)} left`}
        />
        {goalReminders && <InsightList
          title="Needs More Each Month"
          subtitle="At-risk goals and their monthly shortfall"
          items={insights.needMore}
          emptyTitle="No goals are at risk"
          render={(p) => `+${formatCurrency(Math.max(0, p.shortfall))}/mo`}
        />}
        <InsightList
          title="Completed Goals"
          subtitle={`Total allocated across all goals: ${formatCurrency(summary.totalAllocated)}`}
          items={insights.completed}
          emptyTitle="No completed goals yet"
          render={(p) => formatCurrency(p.saved)}
        />
      </div>

      <section className="card p-5">
        <h2 className="font-semibold text-navy-900">Monthly Contributions</h2>
        <p className="mb-4 text-sm text-navy-500">Money added to and withdrawn from goals, last 6 months</p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trend} margin={{ left: 0, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chart.grid} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} />
              <YAxis width={56} tickLine={false} axisLine={false} tickFormatter={formatCompactCurrency} />
              <Tooltip formatter={(value) => formatCurrency(value)} cursor={{ fill: chart.cursor }} />
              <Legend />
              <Bar dataKey="contributed" name="Contributed" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="withdrawn" name="Withdrawn" fill={chart.secondary} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  )
}
