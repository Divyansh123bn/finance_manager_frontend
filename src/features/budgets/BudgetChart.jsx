import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useChartTheme } from '../../hooks/useChartTheme'
import { formatCompactCurrency, formatCurrency } from '../../utils/finance'

// data: [{ name, budget, spent }]
export default function BudgetChart({ data }) {
  const chart = useChartTheme()
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-navy-900">Budget vs Spent</h2>
      <p className="mb-4 text-sm text-navy-500">By category for the selected period</p>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ left: 0, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chart.grid} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 12 }} />
            <YAxis width={56} tickLine={false} axisLine={false} tickFormatter={formatCompactCurrency} />
            <Tooltip formatter={(value) => formatCurrency(value)} cursor={{ fill: chart.cursor }} />
            <Legend />
            <Bar dataKey="budget" name="Budget" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="spent" name="Spent" fill={chart.secondary} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
