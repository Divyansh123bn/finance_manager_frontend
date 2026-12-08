import { CheckCircle2 } from 'lucide-react'
import { useSettings } from '../../settings/SettingsContext'

// Card for one settings area. Shows the latest "saved" notice for this section.
export default function SettingsSection({ id, icon: Icon, title, description, children }) {
  const { notice } = useSettings()
  const message = notice?.section === id ? notice.message : null

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="card scroll-mt-24 p-5 sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`${id}-title`} className="font-semibold text-navy-900">{title}</h2>
          <p className="text-sm text-navy-500">{description}</p>
        </div>
        <p role="status" aria-live="polite" className="min-h-5 text-xs font-medium text-emerald-700">
          {message && (
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-4 w-4" /> {message}
            </span>
          )}
        </p>
      </div>
      {children}
    </section>
  )
}
