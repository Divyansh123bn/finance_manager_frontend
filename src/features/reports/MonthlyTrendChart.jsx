import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useChartTheme } from '../../hooks/useChartTheme'
import { formatCompactCurrency, formatCurrency } from '../../utils/finance'

export default function MonthlyTrendChart({ data }) {
  const chart = useChartTheme()
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-navy-900">Income vs Expenses</h2>
      <p className="mb-4 text-sm text-navy-500">Monthly comparison with net savings</p>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ left: 0, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chart.grid} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} />
            <YAxis width={56} tickLine={false} axisLine={false} tickFormatter={formatCompactCurrency} />
            <Tooltip formatter={(value) => formatCurrency(value)} cursor={{ fill: chart.cursor }} />
            <Legend />
            <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expenses" name="Expenses" fill={chart.secondary} radius={[4, 4, 0, 0]} />
            <Line dataKey="net" name="Net savings" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
