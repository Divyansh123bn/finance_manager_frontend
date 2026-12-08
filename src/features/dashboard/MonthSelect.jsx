import { CalendarDays } from 'lucide-react'

export default function MonthSelect({ value, options, onChange }) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Select month</span>
      <CalendarDays className="pointer-events-none absolute left-3 h-4 w-4 text-navy-400" />
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-lg border border-navy-200 bg-surface py-2 pl-9 pr-8 text-sm font-medium text-navy-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
