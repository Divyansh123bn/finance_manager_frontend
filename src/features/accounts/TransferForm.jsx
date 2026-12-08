import { format } from 'date-fns'
import { useState } from 'react'
import {
  getEmptyTransferValues,
  TRANSFER_DESCRIPTION_MAX_LENGTH,
  toTransferPayload,
  validateTransfer,
} from '../../models/transfer'
import { getErrorMessage } from '../../services/apiClient'
import { formatCurrency, currencyCode } from '../../utils/finance'

const inputClass = (hasError) =>
  `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
    hasError ? 'border-red-400' : 'border-navy-200'
  }`

function Field({ label, error, hint, children }) {
  return (
    <label className="block text-sm font-medium text-navy-700">
      {label}
      <div className="mt-1">{children}</div>
      {hint && !error && <p className="mt-1 text-xs font-normal text-navy-500">{hint}</p>}
      {error && <p role="alert" className="mt-1 text-xs font-normal text-red-600">{error}</p>}
    </label>
  )
}

export default function TransferForm({ activeAccounts, balances, onSubmit, onCancel }) {
  const [values, setValues] = useState(() =>
    getEmptyTransferValues(format(new Date(), 'yyyy-MM-dd'), activeAccounts[0]?.id ?? ''),
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [saving, setSaving] = useState(false)

  const source = activeAccounts.find((a) => a.id === values.fromAccountId)

  const bind = (name) => ({
    value: values[name],
    onChange: (event) => {
      setValues((prev) => ({ ...prev, [name]: event.target.value }))
      setErrors((prev) => ({ ...prev, [name]: undefined, ...(name === 'fromAccountId' && { amount: undefined }) }))
    },
  })

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validation = validateTransfer(values, activeAccounts, balances)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSaving(true)
    setSubmitError(null)
    try {
      await onSubmit(toTransferPayload(values))
    } catch (err) {
      setSubmitError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="From account"
          error={errors.fromAccountId}
          hint={source ? `Available: ${formatCurrency(balances.get(source.id)?.balance ?? 0)}` : undefined}
        >
          <select {...bind('fromAccountId')} className={inputClass(errors.fromAccountId)}>
            <option value="">Select...</option>
            {activeAccounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </Field>
        <Field label="To account" error={errors.toAccountId}>
          <select {...bind('toAccountId')} className={inputClass(errors.toAccountId)}>
            <option value="">Select...</option>
            {activeAccounts.filter((a) => a.id !== values.fromAccountId).map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Amount (${currencyCode()})`} error={errors.amount}>
          <input type="number" inputMode="decimal" step="0.01" min="0" {...bind('amount')} className={inputClass(errors.amount)} />
        </Field>
        <Field label="Date" error={errors.date}>
          <input type="date" {...bind('date')} className={inputClass(errors.date)} />
        </Field>
      </div>

      <Field label="Description (optional)" error={errors.description}>
        <textarea rows={2} maxLength={TRANSFER_DESCRIPTION_MAX_LENGTH + 50} {...bind('description')} className={inputClass(errors.description)} />
      </Field>

      {submitError && <p role="alert" className="text-sm text-red-600">{submitError}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-navy-200 px-4 py-2 text-sm hover:bg-navy-50">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Transferring...' : 'Transfer'}
        </button>
      </div>
    </form>
  )
}
