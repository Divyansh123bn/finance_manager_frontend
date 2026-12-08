import PageHeader from '../../components/ui/PageHeader'
import AppearanceSection from './AppearanceSection'
import DataSection from './DataSection'
import NotificationsSection from './NotificationsSection'
import PreferencesSection from './PreferencesSection'
import ProfileSection from './ProfileSection'
import RegionalSection from './RegionalSection'

const SECTIONS = [
  ['profile', 'Profile'],
  ['appearance', 'Appearance'],
  ['regional', 'Regional'],
  ['notifications', 'Notifications'],
  ['preferences', 'Preferences'],
  ['data', 'Data'],
]

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Manage your profile, appearance and data" />
      <nav aria-label="Settings sections" className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="whitespace-nowrap rounded-full border border-navy-200 bg-surface px-3 py-1.5 text-sm font-medium text-navy-700 hover:bg-navy-50">
            {label}
          </a>
        ))}
      </nav>
      <div className="mx-auto max-w-3xl space-y-6">
        <ProfileSection />
        <AppearanceSection />
        <RegionalSection />
        <NotificationsSection />
        <PreferencesSection />
        <DataSection />
      </div>
    </>
  )
}
