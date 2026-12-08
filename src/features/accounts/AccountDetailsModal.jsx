import { ArrowLeftRight } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import Modal from '../../components/ui/Modal'
import { ACCOUNT_TYPE_LABELS } from '../../models/account'
import { getAccountActivity } from '../../utils/accounts'
import { formatCurrency, formatDate } from '../../utils/finance'

function Row({ label, value, strong }) {
  return (
    <div className={`flex items-center justify-between py-2 text-sm ${strong ? 'font-semibold text-navy-900' : 'text-navy-600'}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

export default function AccountDetailsModal({ account, breakdown, transactions, transfers, accountById, onClose }) {
  const money = (value) => formatCurrency(value, account.currency)
  const activity = getAccountActivity(account.id, transactions, transfers, accountById)

  return (
    <Modal title={account.name} onClose={onClose} size="lg">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge>{ACCOUNT_TYPE_LABELS[account.type]}</Badge>
        <Badge tone={account.isActive ? 'success' : 'warning'}>{account.isActive ? 'Active' : 'Archived'}</Badge>
        <span className="text-xs text-navy-500">{account.currency}</span>
      </div>
      {account.description && <p className="mb-4 text-sm text-navy-600">{account.description}</p>}

      <h3 className="mb-1 text-sm font-semibold text-navy-900">Balance breakdown</h3>
      <dl className="divide-y divide-navy-100 rounded-lg border border-navy-100 px-4">
        <Row label="Opening balance" value={money(breakdown.openingBalance)} />
        <Row label="Income" value={`+ ${money(breakdown.income)}`} />
        <Row label="Expenses" value={`- ${money(breakdown.expenses)}`} />
        <Row label="Transfers in" value={`+ ${money(breakdown.transfersIn)}`} />
        <Row label="Transfers out" value={`- ${money(breakdown.transfersOut)}`} />
        {(breakdown.goalOut > 0 || breakdown.goalIn > 0) && <Row label="Moved to goals" value={`- ${money(breakdown.goalOut)}`} />}
        {(breakdown.goalOut > 0 || breakdown.goalIn > 0) && <Row label="Returned from goals" value={`+ ${money(breakdown.goalIn)}`} />}
        <Row label="Current balance" value={money(breakdown.balance)} strong />
      </dl>

      <h3 className="mb-1 mt-5 text-sm font-semibold text-navy-900">Recent activity</h3>
      {activity.length === 0 ? (
        <p className="text-sm text-navy-500">No activity yet.</p>
      ) : (
        <ul className="divide-y divide-navy-100">
          {activity.map((item) => (
            <li key={`${item.kind}-${item.id}`} className="flex items-center gap-3 py-2 text-sm">
              {item.kind === 'transfer' && <ArrowLeftRight className="h-4 w-4 shrink-0 text-navy-400" />}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-navy-900">{item.title}</p>
                <p className="text-xs text-navy-500">{formatDate(item.date)}</p>
              </div>
              <span className={`shrink-0 font-medium ${item.amount >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {item.amount >= 0 ? '+' : '-'}
                {money(Math.abs(item.amount))}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-navy-400">
        Created {formatDate(account.createdAt.slice(0, 10))} · Updated {formatDate(account.updatedAt.slice(0, 10))}
      </p>
    </Modal>
  )
}
