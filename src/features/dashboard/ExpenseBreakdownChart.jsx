import DonutBreakdown from '../../components/ui/DonutBreakdown'

export default function ExpenseBreakdownChart({ breakdown }) {
  return (
    <DonutBreakdown
      title="Expense Breakdown"
      subtitle="By category for the selected month"
      totalLabel="Total spent"
      emptyTitle="No expenses this month"
      breakdown={breakdown}
    />
  )
}
