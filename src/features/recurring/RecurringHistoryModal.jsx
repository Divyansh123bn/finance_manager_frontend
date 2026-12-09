import Modal from '../../components/ui/Modal'
import { formatCurrency, formatDate } from '../../utils/finance'

export default function RecurringHistoryModal({ recurring, transactions, onClose }) {
  const isIncome = recurring.type === 'INCOME'

  return (
    <Modal title={`${recurring.title}: history`} onClose={onClose}>
      {transactions.length === 0 ? (
        <p className="text-sm text-navy-500">No transactions have been generated yet.</p>
      ) : (
        <ul className="divide-y divide-navy-100">
          {transactions.map((t) => (
            <li key={t.id} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-navy-700">{formatDate(t.date)}</span>
              <span className={`font-medium ${isIncome ? 'text-emerald-600' : 'text-red-600'}`}>
                {isIncome ? '+' : '-'}
                {formatCurrency(t.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-navy-400">{transactions.length} generated {transactions.length === 1 ? 'transaction' : 'transactions'}</p>
    </Modal>
  )
}
