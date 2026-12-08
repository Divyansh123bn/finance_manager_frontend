import { Globe } from 'lucide-react'
import SelectField from '../../components/ui/SelectField'
import { useSettings } from '../../settings/SettingsContext'
import { CURRENCIES, DATE_FORMATS, WEEK_STARTS } from '../../settings/settingsModel'
import { formatCurrency, formatDate, todayISO } from '../../utils/finance'
import SettingsSection from './SettingsSection'

export default function RegionalSection() {
  const { settings, updateSection, showNotice } = useSettings()
  const { currency, dateFormat, weekStartsOn } = settings.regional

  const change = (name, value, message) => {
    updateSection('regional', { [name]: value })
    showNotice('regional', message)
  }

  return (
    <SettingsSection id="regional" icon={Globe} title="Regional preferences" description="How amounts and dates are shown everywhere in the app.">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Display currency"
          value={currency}
          options={Object.entries(CURRENCIES).map(([code, { label }]) => [code, label])}
          onChange={(value) => change('currency', value, 'Currency updated')}
          hint="Changes the symbol and number format only."
        />
        <SelectField
          label="Date format"
          value={dateFormat}
          options={Object.entries(DATE_FORMATS).map(([value, { label }]) => [value, label])}
          onChange={(value) => change('dateFormat', value, 'Date format updated')}
        />
        <SelectField
          label="First day of the week"
          value={String(weekStartsOn)}
          options={Object.entries(WEEK_STARTS)}
          onChange={(value) => change('weekStartsOn', Number(value), 'Week start updated')}
          hint="Saved for week-based views. Date pickers follow your browser's settings."
        />
        <div className="rounded-lg bg-navy-50 p-3 text-sm">
          <p className="text-xs text-navy-500">Preview</p>
          <p className="font-semibold text-navy-900">{formatCurrency(1234567.89)}</p>
          <p className="text-navy-700">{formatDate(todayISO())}</p>
        </div>
      </div>
      <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
        This is a display setting. Your stored amounts are never changed and no exchange rates are applied, so 1,000 stays 1,000 in any currency.
      </p>
    </SettingsSection>
  )
}
