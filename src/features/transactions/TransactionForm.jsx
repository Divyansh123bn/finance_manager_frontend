import { format } from 'date-fns'
import { currencyCode } from '../../utils/finance'
import { useState } from 'react'
import {
  DESCRIPTION_MAX_LENGTH,
  getEmptyTransactionValues,
  TITLE_MAX_LENGTH,
  toFormValues,
  toPayload,
  TRANSACTION_TYPE_LABELS,
  validateTransaction,
} from '../../models/transaction'
import { getErrorMessage } from '../../services/apiClient'

const inputClass = (hasError) =>
  `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
    hasError ? 'border-red-400' : 'border-navy-200'
  }`

function Field({ label, error, children }) {
  return (
    <label className="block text-sm font-medium text-navy-700">
      {label}
      <div className="mt-1">{children}</div>
      {error && <p role="alert" className="mt-1 text-xs font-normal text-red-600">{error}</p>}
    </label>
  )
}

export default function TransactionForm({ transaction, categories, accounts, onSubmit, onCancel }) {
  const [values, setValues] = useState(() =>
    transaction ? toFormValues(transaction) : getEmptyTransactionValues(format(new Date(), 'yyyy-MM-dd')),
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [saving, setSaving] = useState(false)

  const availableCategories = categories.filter((c) => c.type === values.type)

  const setField = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value, ...(name === 'type' && { categoryId: '' }) }))
    setErrors((prev) => ({ ...prev, [name]: undefined, ...(name === 'type' && { categoryId: undefined }) }))
  }
  const bind = (name) => ({ value: values[name], onChange: (event) => setField(name, event.target.value) })

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validation = validateTransaction(values)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSaving(true)
    setSubmitError(null)
    try {
      await onSubmit(toPayload(values))
    } catch (err) {
      setSubmitError(getErrorMessage(err))
      setSaving(false)
    }
  }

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
              values.type === type
                ? `bg-surface shadow-sm ${type === 'INCOME' ? 'text-emerald-700' : 'text-red-600'}`
                : 'text-navy-500'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <Field label="Title" error={errors.title}>
        <input type="text" maxLength={TITLE_MAX_LENGTH + 20} {...bind('title')} className={inputClass(errors.title)} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`Amount (${currencyCode()})`} error={errors.amount}>
          <input type="number" inputMode="decimal" step="0.01" min="0" {...bind('amount')} className={inputClass(errors.amount)} />
        </Field>
        <Field label="Date" error={errors.date}>
          <input type="date" {...bind('date')} className={inputClass(errors.date)} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" error={errors.categoryId}>
          <select {...bind('categoryId')} className={inputClass(errors.categoryId)}>
            <option value="">Select...</option>
            {availableCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Account" error={errors.accountId}>
          <select {...bind('accountId')} className={inputClass(errors.accountId)}>
            <option value="">Select...</option>
            {accounts.filter((a) => a.isActive || a.id === transaction?.accountId).map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Description (optional)" error={errors.description}>
        <textarea rows={3} maxLength={DESCRIPTION_MAX_LENGTH + 50} {...bind('description')} className={inputClass(errors.description)} />
      </Field>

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
