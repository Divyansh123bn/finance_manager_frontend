import { useState } from 'react'
import FormField from '../../components/ui/FormField'
import { inputClass } from '../../components/ui/inputClass'
import {
  CONTRIBUTION_TYPES,
  getEmptyContributionValues,
  NOTES_MAX_LENGTH,
  toContributionFormValues,
  toContributionPayload,
  validateContribution,
} from '../../models/goal'
import { getErrorMessage } from '../../services/apiClient'
import { todayISO, currencyCode } from '../../utils/finance'

// type: CONTRIBUTION | WITHDRAWAL. entry: existing entry when editing. onSubmit(payload, requestId).
export default function ContributionForm({ type, goal, entry, accounts, onSubmit, onCancel }) {
  const isWithdrawal = type === CONTRIBUTION_TYPES.WITHDRAWAL
  const [values, setValues] = useState(() =>
    entry ? toContributionFormValues(entry) : getEmptyContributionValues({ today: todayISO(), accountId: goal.accountId ?? '' }),
  )
  // One id per opened form: a double click or retry of the same submit is recorded once.
  const [requestId] = useState(() => crypto.randomUUID())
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
    if (saving) return
    const validation = validateContribution(values, todayISO())
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSaving(true)
    setSubmitError(null)
    try {
      await onSubmit(toContributionPayload(values, type), requestId)
    } catch (err) {
      setSubmitError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={`Amount (${currencyCode()})`} error={errors.amount}>
          <input type="number" inputMode="decimal" step="0.01" min="0" {...bind('amount')} className={inputClass(errors.amount)} />
        </FormField>
        <FormField label="Date" error={errors.date}>
          <input type="date" max={todayISO()} {...bind('date')} className={inputClass(errors.date)} />
        </FormField>
      </div>

      <FormField
        label={isWithdrawal ? 'Return money to account (optional)' : 'Take money from account (optional)'}
        hint="Leave empty to only record the savings, without changing an account balance."
      >
        <select {...bind('accountId')} className={inputClass(false)}>
          <option value="">No account</option>
          {accounts.filter((a) => a.isActive || a.id === entry?.accountId).map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </FormField>

      <FormField label="Notes (optional)" error={errors.notes}>
        <textarea rows={2} maxLength={NOTES_MAX_LENGTH + 50} {...bind('notes')} className={inputClass(errors.notes)} />
      </FormField>

      {submitError && <p role="alert" className="text-sm text-red-600">{submitError}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-navy-200 px-4 py-2 text-sm hover:bg-navy-50">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : entry ? 'Save changes' : isWithdrawal ? 'Withdraw' : 'Add money'}
        </button>
      </div>
    </form>
  )
}
