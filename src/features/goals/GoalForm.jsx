import { useState } from 'react'
import FormField from '../../components/ui/FormField'
import { inputClass } from '../../components/ui/inputClass'
import {
  GOAL_CATEGORIES,
  GOAL_DESCRIPTION_MAX_LENGTH,
  GOAL_NAME_MAX_LENGTH,
  GOAL_PRIORITIES,
  getEmptyGoalValues,
  toGoalFormValues,
  toGoalPayload,
  validateGoal,
} from '../../models/goal'
import { getErrorMessage } from '../../services/apiClient'
import { todayISO, currencyCode } from '../../utils/finance'

// goal: existing goal when editing. onSubmit(payload, initialAmount).
export default function GoalForm({ goal, accounts, onSubmit, onCancel }) {
  const isNew = !goal
  const [values, setValues] = useState(() => (goal ? toGoalFormValues(goal) : getEmptyGoalValues()))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [saving, setSaving] = useState(false)

  const bind = (name) => ({
    value: values[name],
    onChange: (event) => {
      setValues((prev) => ({ ...prev, [name]: event.target.value }))
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    },
  })

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validation = validateGoal(values, { isNew, today: todayISO() })
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSaving(true)
    setSubmitError(null)
    try {
      await onSubmit(toGoalPayload(values), isNew ? Number(values.currentAmount) : 0)
    } catch (err) {
      setSubmitError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField label="Goal name" error={errors.name}>
        <input type="text" maxLength={GOAL_NAME_MAX_LENGTH + 20} {...bind('name')} className={inputClass(errors.name)} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Category" error={errors.category}>
          <select {...bind('category')} className={inputClass(errors.category)}>
            {Object.entries(GOAL_CATEGORIES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Priority" error={errors.priority}>
          <select {...bind('priority')} className={inputClass(errors.priority)}>
            {Object.entries(GOAL_PRIORITIES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={`Target amount (${currencyCode()})`} error={errors.targetAmount}>
          <input type="number" inputMode="decimal" step="0.01" min="0" {...bind('targetAmount')} className={inputClass(errors.targetAmount)} />
        </FormField>
        <FormField label="Target date" error={errors.targetDate}>
          <input type="date" {...bind('targetDate')} className={inputClass(errors.targetDate)} />
        </FormField>
      </div>

      {isNew && (
        <FormField label={`Already saved (${currencyCode()})`} error={errors.currentAmount} hint="Recorded as the first contribution. It does not move money between accounts.">
          <input type="number" inputMode="decimal" step="0.01" min="0" {...bind('currentAmount')} className={inputClass(errors.currentAmount)} />
        </FormField>
      )}

      <FormField label="Savings account (optional)" hint="Default account for contributions. Money moves in and out of it.">
        <select {...bind('accountId')} className={inputClass(false)}>
          <option value="">None</option>
          {accounts.filter((a) => a.isActive || a.id === goal?.accountId).map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </FormField>

      <FormField label="Description (optional)" error={errors.description}>
        <textarea rows={2} maxLength={GOAL_DESCRIPTION_MAX_LENGTH + 50} {...bind('description')} className={inputClass(errors.description)} />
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
