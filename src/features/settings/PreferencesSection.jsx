import { SlidersHorizontal } from 'lucide-react'
import SelectField from '../../components/ui/SelectField'
import { useSettings } from '../../settings/SettingsContext'
import { DASHBOARD_RANGES, DENSITIES, LANDING_PAGES, TRANSACTION_SORTS } from '../../settings/settingsModel'
import SettingsSection from './SettingsSection'

export default function PreferencesSection() {
  const { settings, updateSection, showNotice } = useSettings()
  const { dashboardRange, transactionSort, landingPage, density } = settings.preferences

  const change = (name) => (value) => {
    updateSection('preferences', { [name]: value })
    showNotice('preferences', 'Preference saved')
  }

  return (
    <SettingsSection id="preferences" icon={SlidersHorizontal} title="Application preferences" description="Defaults used when you open the app and its pages.">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Dashboard starts on" value={dashboardRange} options={Object.entries(DASHBOARD_RANGES)} onChange={change('dashboardRange')} />
        <SelectField label="Default transaction sorting" value={transactionSort} options={Object.entries(TRANSACTION_SORTS)} onChange={change('transactionSort')} />
        <SelectField label="Open the app on" value={landingPage} options={Object.entries(LANDING_PAGES)} onChange={change('landingPage')} hint="Used when you open the app, not when you click Dashboard." />
        <SelectField label="Display density" value={density} options={Object.entries(DENSITIES)} onChange={change('density')} hint="Compact shrinks text and spacing." />
      </div>
    </SettingsSection>
  )
}
