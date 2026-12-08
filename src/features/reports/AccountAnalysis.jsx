import Badge from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/StateViews'
import { ACCOUNT_TYPE_LABELS } from '../../models/account'
import { formatCurrency } from '../../utils/finance'

export default function AccountAnalysis({ rows }) {
  return (
    <section className="card">
      <div className="p-5 pb-2">
        <h2 className="font-semibold text-navy-900">Accounts</h2>
        <p className="text-sm text-navy-500">
          Balance is as of the end of the period. Income and expenses exclude transfers between accounts.
        </p>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No accounts yet" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-100 text-navy-500">
              <tr>
                <th className="px-5 py-3 font-medium">Account</th>
                <th className="px-5 py-3 text-right font-medium">Balance</th>
                <th className="px-5 py-3 text-right font-medium">Income</th>
                <th className="px-5 py-3 text-right font-medium">Expenses</th>
                <th className="px-5 py-3 text-right font-medium">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-navy-900">{row.name}</p>
                    <p className="flex items-center gap-1.5 text-xs text-navy-500">
                      {ACCOUNT_TYPE_LABELS[row.type]}
                      {!row.isActive && <Badge tone="warning">Archived</Badge>}
                    </p>
                  </td>
                  <td className={`whitespace-nowrap px-5 py-3 text-right font-medium ${row.balance < 0 ? 'text-red-600' : 'text-navy-900'}`}>
                    {formatCurrency(row.balance)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right text-emerald-600">{formatCurrency(row.income)}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right text-red-600">{formatCurrency(row.expenses)}</td>
                  <td className={`whitespace-nowrap px-5 py-3 text-right font-medium ${row.net < 0 ? 'text-red-600' : 'text-navy-900'}`}>
                    {formatCurrency(row.net)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
