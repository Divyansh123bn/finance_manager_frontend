const tones = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
}

export default function ProgressBar({ percent, tone = 'success', label }) {
  const clamped = Math.min(100, Math.max(0, percent))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className="h-2 w-full overflow-hidden rounded-full bg-navy-100"
    >
      <div className={`h-full rounded-full transition-all ${tones[tone]}`} style={{ width: `${clamped}%` }} />
    </div>
  )
}
