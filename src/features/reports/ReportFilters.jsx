import { REPORT_PRESET_LABELS, REPORT_PRESETS } from '../../utils/reports'

const controlClass =
  'rounded-lg border border-navy-200 bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500'

export default function ReportFilters({ filter, onChange }) {
  const isCustom = filter.preset === REPORT_PRESETS.CUSTOM
  const invalidCustom = isCustom && filter.customStart && filter.customEnd && filter.customStart > filter.customEnd

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium text-navy-500">
          Period
          <select
            value={filter.preset}
            onChange={(e) => onChange({ ...filter, preset: e.target.value })}
            className={`${controlClass} mt-1 block font-medium text-navy-800`}
          >
            {Object.entries(REPORT_PRESET_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        {isCustom && (
          <>
            <label className="text-xs font-medium text-navy-500">
              From
              <input
                type="date"
                value={filter.customStart}
                max={filter.customEnd || undefined}
                onChange={(e) => onChange({ ...filter, customStart: e.target.value })}
                className={`${controlClass} mt-1 block`}
              />
            </label>
            <label className="text-xs font-medium text-navy-500">
              To
              <input
                type="date"
                value={filter.customEnd}
                min={filter.customStart || undefined}
                onChange={(e) => onChange({ ...filter, customEnd: e.target.value })}
                className={`${controlClass} mt-1 block`}
              />
            </label>
          </>
        )}
      </div>
      {invalidCustom && <p role="alert" className="mt-2 text-sm text-red-600">The start date must be on or before the end date.</p>}
    </div>
  )
}
