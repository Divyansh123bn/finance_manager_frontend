import { Link } from 'react-router-dom'
import { EmptyState } from '../../components/ui/StateViews'
import TransactionTable from '../transactions/TransactionTable'

export default function RecentTransactions({ transactions, categoryById, accountById }) {
  return (
    <section className="card">
      <div className="flex items-center justify-between p-5 pb-2">
        <h2 className="font-semibold text-navy-900">Recent Transactions</h2>
        <Link to="/transactions" className="text-sm font-medium text-emerald-700 hover:underline">
          View all
        </Link>
      </div>
      {transactions.length === 0 ? (
        <EmptyState title="No transactions yet" />
      ) : (
        <TransactionTable
          transactions={transactions}
          categoryById={categoryById}
          accountById={accountById}
          showAccount={false}
          showStatus
        />
      )}
    </section>
  )
}
