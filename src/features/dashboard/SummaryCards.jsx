import { PiggyBank, Receipt, TrendingUp, Wallet } from 'lucide-react'
import SummaryCard from '../../components/ui/SummaryCard'

const cards = [
  { key: 'balance', label: 'Total Balance', icon: Wallet, positiveIsGood: true },
  { key: 'income', label: 'Monthly Income', icon: TrendingUp, positiveIsGood: true },
  { key: 'expenses', label: 'Monthly Expenses', icon: Receipt, positiveIsGood: false },
  { key: 'savings', label: 'Monthly Savings', icon: PiggyBank, positiveIsGood: true },
]

export default function SummaryCards({ summary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ key, ...card }) => (
        <SummaryCard key={key} {...card} value={summary[key].value} change={summary[key].change} />
      ))}
    </div>
  )
}
