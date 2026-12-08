import { Bell } from 'lucide-react'
import ToggleSwitch from '../../components/ui/ToggleSwitch'
import { useSettings } from '../../settings/SettingsContext'
import { NOTIFICATION_OPTIONS } from '../../settings/settingsModel'
import SettingsSection from './SettingsSection'

export default function NotificationsSection() {
  const { settings, updateSection, showNotice } = useSettings()

  return (
    <SettingsSection
      id="notifications"
      icon={Bell}
      title="Notifications"
      description="Choose which reminders and alerts appear inside the app. No browser or email notifications are sent."
    >
      <div className="divide-y divide-navy-100">
        {Object.entries(NOTIFICATION_OPTIONS).map(([key, { label, description }]) => (
          <ToggleSwitch
            key={key}
            label={label}
            description={description}
            checked={settings.notifications[key]}
            onChange={(checked) => {
              updateSection('notifications', { [key]: checked })
              showNotice('notifications', 'Preference saved')
            }}
          />
        ))}
      </div>
    </SettingsSection>
  )
}
