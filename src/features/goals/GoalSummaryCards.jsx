import { CheckCircle2, Flag, PiggyBank, Target, Wallet } from 'lucide-react'
import SummaryCard from '../../components/ui/SummaryCard'

export default function GoalSummaryCards({ summary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <SummaryCard label="Active Goals" value={summary.activeCount} icon={Flag} formatValue={String} hint="In progress" />
      <SummaryCard label="Total Target" value={summary.totalTarget} icon={Target} hint="Active goals" />
      <SummaryCard label="Total Saved" value={summary.totalSaved} icon={PiggyBank} hint="Active goals" />
      <SummaryCard label="Remaining" value={summary.totalRemaining} icon={Wallet} hint="Still to save" />
      <SummaryCard label="Completed" value={summary.completedCount} icon={CheckCircle2} formatValue={String} hint="Goals reached" />
    </div>
  )
}
