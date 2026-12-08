import { Monitor, Moon, Palette, Sun } from 'lucide-react'
import { useSettings } from '../../settings/SettingsContext'
import { THEMES } from '../../settings/settingsModel'
import SettingsSection from './SettingsSection'

const THEME_ICONS = { light: Sun, dark: Moon, system: Monitor }

export default function AppearanceSection() {
  const { settings, resolvedTheme, updateSection, showNotice } = useSettings()
  const current = settings.appearance.theme

  return (
    <SettingsSection id="appearance" icon={Palette} title="Appearance" description="Applied immediately across every page.">
      <div role="radiogroup" aria-label="Theme" className="grid gap-3 sm:grid-cols-3">
        {Object.entries(THEMES).map(([value, label]) => {
          const Icon = THEME_ICONS[value]
          const selected = current === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                updateSection('appearance', { theme: value })
                showNotice('appearance', `${label} theme applied`)
              }}
              className={`flex items-center gap-3 rounded-lg border p-3 text-left text-sm font-medium ${
                selected ? 'border-emerald-500 bg-emerald-50 text-navy-900' : 'border-navy-200 text-navy-700 hover:bg-navy-50'
              }`}
            >
              <Icon className="h-5 w-5" /> {label}
            </button>
          )
        })}
      </div>
      {current === 'system' && (
        <p className="mt-3 text-xs text-navy-500">Following your device: currently {resolvedTheme}. It switches automatically when your device does.</p>
      )}
    </SettingsSection>
  )
}
