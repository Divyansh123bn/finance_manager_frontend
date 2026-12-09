import { useState } from 'react'
import FormField from '../../components/ui/FormField'
import { inputClass } from '../../components/ui/inputClass'
import {
  BILL_FREQUENCY_LABELS,
  BILL_NAME_MAX_LENGTH,
  BILL_NOTES_MAX_LENGTH,
  getEmptyBillValues,
  toBillFormValues,
  toBillPayload,
  validateBill,
} from '../../models/bill'
import { getErrorMessage } from '../../services/apiClient'
import { todayISO, currencyCode } from '../../utils/finance'

export default function BillForm({ bill, categories, accounts, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => (bill ? toBillFormValues(bill) : getEmptyBillValues(todayISO())))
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
    const validation = validateBill(values, accounts, categories)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSaving(true)
    setSubmitError(null)
    try {
      await onSubmit(toBillPayload(values))
    } catch (err) {
      setSubmitError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField label="Bill name" error={errors.name}>
        <input type="text" maxLength={BILL_NAME_MAX_LENGTH + 20} {...bind('name')} className={inputClass(errors.name)} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={`Amount (${currencyCode()})`} error={errors.amount}>
          <input type="number" inputMode="decimal" step="0.01" min="0" {...bind('amount')} className={inputClass(errors.amount)} />
        </FormField>
        <FormField label="Due date" error={errors.dueDate}>
          <input type="date" {...bind('dueDate')} className={inputClass(errors.dueDate)} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Category" error={errors.categoryId}>
          <select {...bind('categoryId')} className={inputClass(errors.categoryId)}>
            <option value="">Select...</option>
            {categories.filter((c) => c.type === 'EXPENSE').map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Pay from account" error={errors.accountId}>
          <select {...bind('accountId')} className={inputClass(errors.accountId)}>
            <option value="">Select...</option>
            {accounts.filter((a) => a.isActive || a.id === bill?.accountId).map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField label="Frequency" error={errors.frequency} hint="Recurring bills move to the next due date after each payment.">
        <select {...bind('frequency')} className={inputClass(errors.frequency)}>
          {Object.entries(BILL_FREQUENCY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </FormField>

      <FormField label="Notes (optional)" error={errors.notes}>
        <textarea rows={2} maxLength={BILL_NOTES_MAX_LENGTH + 50} {...bind('notes')} className={inputClass(errors.notes)} />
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
