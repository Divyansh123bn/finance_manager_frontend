import { User } from 'lucide-react'
import { useState } from 'react'
import Avatar from '../../components/ui/Avatar'
import FormField from '../../components/ui/FormField'
import { inputClass } from '../../components/ui/inputClass'
import { useSettings } from '../../settings/SettingsContext'
import { validateProfile } from '../../settings/settingsModel'
import SettingsSection from './SettingsSection'

export default function ProfileSection() {
  const { settings, updateSection, showNotice } = useSettings()
  const saved = settings.profile
  const [draft, setDraft] = useState(saved)
  const [errors, setErrors] = useState({})

  const dirty = Object.keys(saved).some((key) => draft[key] !== saved[key])
  const bind = (name) => ({
    value: draft[name],
    onChange: (event) => {
      setDraft((prev) => ({ ...prev, [name]: event.target.value }))
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    },
  })

  const handleSave = (event) => {
    event.preventDefault()
    const validation = validateProfile(draft)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return
    const cleaned = Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, value.trim()]))
    updateSection('profile', cleaned)
    setDraft(cleaned)
    showNotice('profile', 'Profile saved')
  }

  const handleCancel = () => {
    setDraft(saved)
    setErrors({})
  }

  return (
    <SettingsSection id="profile" icon={User} title="Profile" description="Stored on this device only. Sign-in is not available yet, so your email is not verified.">
      <form onSubmit={handleSave} noValidate className="space-y-4">
        <div className="flex items-center gap-4">
          <Avatar fullName={draft.fullName} imageUrl={draft.avatarUrl.trim()} className="h-16 w-16 text-xl" />
          <p className="text-xs text-navy-500">Shows your initials unless an image URL is set.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Full name" error={errors.fullName}>
            <input type="text" autoComplete="name" {...bind('fullName')} className={inputClass(errors.fullName)} />
          </FormField>
          <FormField label="Email address" error={errors.email} hint="Optional. Not verified.">
            <input type="email" autoComplete="email" {...bind('email')} className={inputClass(errors.email)} />
          </FormField>
          <FormField label="Phone number (optional)" error={errors.phone}>
            <input type="tel" autoComplete="tel" {...bind('phone')} className={inputClass(errors.phone)} />
          </FormField>
          <FormField label="Avatar image URL (optional)" error={errors.avatarUrl}>
            <input type="url" placeholder="https://" {...bind('avatarUrl')} className={inputClass(errors.avatarUrl)} />
          </FormField>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={handleCancel} disabled={!dirty} className="rounded-lg border border-navy-200 px-4 py-2 text-sm hover:bg-navy-50 disabled:opacity-50">
            Cancel
          </button>
          <button type="submit" disabled={!dirty} className="btn-primary">Save changes</button>
        </div>
      </form>
    </SettingsSection>
  )
}
