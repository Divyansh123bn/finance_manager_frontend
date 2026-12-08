import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatCurrency } from '../../utils/finance'
import { EmptyState } from './StateViews'

// breakdown: { total, items: [{ id, name, color, value, percent }] }
export default function DonutBreakdown({ title, subtitle, totalLabel, emptyTitle, breakdown }) {
  const { total, items } = breakdown

  return (
    <section className="card p-5">
      <h2 className="font-semibold text-navy-900">{title}</h2>
      <p className="mb-4 text-sm text-navy-500">{subtitle}</p>

      {items.length === 0 ? (
        <EmptyState title={emptyTitle} />
      ) : (
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative h-56 w-56 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={items} dataKey="value" nameKey="name" innerRadius={68} outerRadius={100} paddingAngle={2} stroke="none">
                  {items.map((item) => (
                    <Cell key={item.id} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
              <span className="text-xs text-navy-500">{totalLabel}</span>
              <span className="text-base font-semibold text-navy-900">{formatCurrency(total)}</span>
            </div>
          </div>

          <ul className="w-full min-w-0 flex-1 space-y-2.5">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="flex-1 truncate text-navy-700">{item.name}</span>
                <span className="font-medium text-navy-900">{item.percent.toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
