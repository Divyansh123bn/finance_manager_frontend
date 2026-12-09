import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useChartTheme } from '../../hooks/useChartTheme'
import { EmptyState } from '../../components/ui/StateViews'
import { formatCompactCurrency, formatCurrency } from '../../utils/finance'

// trends: { series: [{ id, name, color }], data: [{ month, [categoryId]: amount }] }
export default function CategoryTrendChart({ trends }) {
  const chart = useChartTheme()
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-navy-900">Category Trends</h2>
      <p className="mb-4 text-sm text-navy-500">Monthly spending in your top categories</p>
      {trends.series.length === 0 ? (
        <EmptyState title="No expenses to show" />
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trends.data} margin={{ left: 0, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chart.grid} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} />
              <YAxis width={56} tickLine={false} axisLine={false} tickFormatter={formatCompactCurrency} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Legend />
              {trends.series.map((s) => (
                <Line key={s.id} dataKey={s.id} name={s.name} stroke={s.color} strokeWidth={2} dot={{ r: 2 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}
