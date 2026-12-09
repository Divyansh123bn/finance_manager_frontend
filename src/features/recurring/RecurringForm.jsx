import { useState } from 'react'
import FormField from '../../components/ui/FormField'
import { inputClass } from '../../components/ui/inputClass'
import {
  getEmptyRecurringValues,
  RECURRING_DESCRIPTION_MAX_LENGTH,
  RECURRING_FREQUENCY_LABELS,
  RECURRING_TITLE_MAX_LENGTH,
  toRecurringFormValues,
  toRecurringPayload,
  validateRecurring,
} from '../../models/recurring'
import { TRANSACTION_TYPE_LABELS } from '../../models/transaction'
import { getErrorMessage } from '../../services/apiClient'
import { todayISO, currencyCode } from '../../utils/finance'

export default function RecurringForm({ recurring, categories, accounts, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => (recurring ? toRecurringFormValues(recurring) : getEmptyRecurringValues(todayISO())))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [saving, setSaving] = useState(false)

  const setField = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value, ...(name === 'type' && { categoryId: '' }) }))
    setErrors((prev) => ({ ...prev, [name]: undefined, ...(name === 'type' && { categoryId: undefined }) }))
  }
  const bind = (name) => ({ value: values[name], onChange: (event) => setField(name, event.target.value) })

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validation = validateRecurring(values, accounts, categories)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSaving(true)
    setSubmitError(null)
    try {
      await onSubmit(toRecurringPayload(values))
    } catch (err) {
      setSubmitError(getErrorMessage(err))
      setSaving(false)
    }
  }

  const availableCategories = categories.filter((c) => c.type === values.type)

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div role="radiogroup" aria-label="Transaction type" className="grid grid-cols-2 gap-1 rounded-lg bg-navy-100 p-1">
        {Object.entries(TRANSACTION_TYPE_LABELS).map(([type, label]) => (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={values.type === type}
            onClick={() => setField('type', type)}
            className={`rounded-md py-1.5 text-sm font-medium ${
              values.type === type ? `bg-surface shadow-sm ${type === 'INCOME' ? 'text-emerald-700' : 'text-red-600'}` : 'text-navy-500'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <FormField label="Title" error={errors.title}>
        <input type="text" maxLength={RECURRING_TITLE_MAX_LENGTH + 20} {...bind('title')} className={inputClass(errors.title)} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={`Amount (${currencyCode()})`} error={errors.amount}>
          <input type="number" inputMode="decimal" step="0.01" min="0" {...bind('amount')} className={inputClass(errors.amount)} />
        </FormField>
        <FormField label="Frequency" error={errors.frequency}>
          <select {...bind('frequency')} className={inputClass(errors.frequency)}>
            {Object.entries(RECURRING_FREQUENCY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Category" error={errors.categoryId}>
          <select {...bind('categoryId')} className={inputClass(errors.categoryId)}>
            <option value="">Select...</option>
            {availableCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Account" error={errors.accountId}>
          <select {...bind('accountId')} className={inputClass(errors.accountId)}>
            <option value="">Select...</option>
            {accounts.filter((a) => a.isActive || a.id === recurring?.accountId).map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Start date"
          error={errors.startDate}
          hint="Occurrences from the start date up to today are created automatically."
        >
          <input type="date" {...bind('startDate')} className={inputClass(errors.startDate)} />
        </FormField>
        <FormField label="End date (optional)" error={errors.endDate}>
          <input type="date" min={values.startDate || undefined} {...bind('endDate')} className={inputClass(errors.endDate)} />
        </FormField>
      </div>

      <FormField label="Description (optional)" error={errors.description}>
        <textarea rows={2} maxLength={RECURRING_DESCRIPTION_MAX_LENGTH + 50} {...bind('description')} className={inputClass(errors.description)} />
      </FormField>

      {submitError && <p role="alert" className="text-sm text-red-600">{submitError}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-navy-200 px-4 py-2 text-sm hover:bg-navy-50">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  )
}
