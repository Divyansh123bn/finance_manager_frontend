import { Download } from 'lucide-react'
import { useState } from 'react'
import DonutBreakdown from '../../components/ui/DonutBreakdown'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews'
import { downloadCsv } from '../../utils/csv'
import {
  categoryExportRows,
  exportFileName,
  monthlyExportRows,
  REPORT_PRESETS,
  transactionExportRows,
} from '../../utils/reports'
import BudgetChart from '../budgets/BudgetChart'
import BudgetSummaryCards from '../budgets/BudgetSummaryCards'
import TopSpendingCategories from '../dashboard/TopSpendingCategories'
import AccountAnalysis from './AccountAnalysis'
import BudgetAnalysisTable from './BudgetAnalysisTable'
import CategoryTrendChart from './CategoryTrendChart'
import MonthlyTrendChart from './MonthlyTrendChart'
import OverviewCards from './OverviewCards'
import ReportFilters from './ReportFilters'
import { useReports } from './useReports'

const INITIAL_FILTER = { preset: REPORT_PRESETS.LAST_6_MONTHS, customStart: '', customEnd: '' }

function SectionTitle({ children }) {
  return <h2 className="mb-3 mt-2 text-lg font-semibold text-navy-900">{children}</h2>
}

export default function ReportsPage() {
  const [filter, setFilter] = useState(INITIAL_FILTER)
  const r = useReports(filter)
  const { report, range } = r

  // Each export is built from the same filtered report that is on screen.
  const exports = report && [
    { label: 'Transactions', kind: 'transactions', rows: () => transactionExportRows(report.rangeTransactions, r.categoryById, r.accountById), empty: report.rangeTransactions.length === 0 },
    { label: 'Categories', kind: 'category-expenses', rows: () => categoryExportRows(report.breakdown), empty: report.breakdown.items.length === 0 },
    { label: 'Monthly summary', kind: 'monthly-summary', rows: () => monthlyExportRows(report.series), empty: report.rangeTransactions.length === 0 },
  ]

  let content
  if (r.loading) content = <LoadingState label="Building reports..." />
  else if (r.error) content = <ErrorState message={r.error} onRetry={r.reload} />
  else if (!report) {
    content = (
      <div className="card">
        <EmptyState title="Choose a date range" description="Select a start and end date to build the report." />
      </div>
    )
  } else {
    content = (
      <div className="space-y-6">
        {report.rangeTransactions.length === 0 && (
          <p role="status" className="rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
            No transactions in this period.
          </p>
        )}
        <OverviewCards overview={report.overview} />
        <MonthlyTrendChart data={report.series} />

        <SectionTitle>Expense analysis</SectionTitle>
        <div className="grid gap-6 xl:grid-cols-2">
          <DonutBreakdown
            title="Expense Breakdown"
            subtitle="By category for the selected period"
            totalLabel="Total spent"
            emptyTitle="No expenses in this period"
            breakdown={report.breakdown}
          />
          <TopSpendingCategories
            items={report.breakdown.items.slice(0, 5)}
            title="Highest Spending Categories"
            subtitle="For the selected period"
          />
        </div>
        <CategoryTrendChart trends={report.trends} />

        <SectionTitle>Account analysis</SectionTitle>
        <div className="grid gap-6 xl:grid-cols-2">
          <AccountAnalysis rows={report.accounts.rows} />
          <DonutBreakdown
            title="Account Distribution"
            subtitle="Share of balance across active accounts"
            totalLabel="Total in accounts"
            emptyTitle="No account balances to show"
            breakdown={report.accounts.distribution}
          />
        </div>

        <SectionTitle>Budget analysis</SectionTitle>
        <BudgetSummaryCards summary={report.budgets.summary} />
        {report.budgets.progress.length > 0 && <BudgetChart data={report.budgets.chartData} />}
        <BudgetAnalysisTable progress={report.budgets.progress} categoryById={r.categoryById} />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Reports"
        description="Analyze your income, spending, accounts and budgets"
        action={
          <div className="flex flex-wrap gap-2" role="group" aria-label="Export CSV">
            {exports?.map((e) => (
              <button
                key={e.kind}
                type="button"
                disabled={e.empty}
                onClick={() => downloadCsv(exportFileName(e.kind, range), e.rows())}
                className="inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-surface px-3 py-2 text-sm font-medium text-navy-800 hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-4 w-4" /> {e.label}
              </button>
            ))}
          </div>
        }
      />
      <ReportFilters filter={filter} onChange={setFilter} />
      {content}
    </>
  )
}
