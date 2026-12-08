import DonutBreakdown from '../../components/ui/DonutBreakdown'

export default function AccountDistributionChart({ distribution }) {
  return (
    <DonutBreakdown
      title="Account Distribution"
      subtitle="Share of balance across active accounts"
      totalLabel="Total in accounts"
      emptyTitle="No account balances to show"
      breakdown={distribution}
    />
  )
}
