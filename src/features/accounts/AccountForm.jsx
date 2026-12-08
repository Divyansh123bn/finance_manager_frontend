import { useState } from 'react'
import {
  ACCOUNT_DESCRIPTION_MAX_LENGTH,
  ACCOUNT_NAME_MAX_LENGTH,
  ACCOUNT_TYPE_LABELS,
  getEmptyAccountValues,
  SUPPORTED_CURRENCIES,
  toAccountFormValues,
  toAccountPayload,
  validateAccount,
} from '../../models/account'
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

export default function AccountForm({ account, accounts, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => (account ? toAccountFormValues(account) : getEmptyAccountValues()))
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
    const validation = validateAccount(values, accounts, account?.id)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSaving(true)
    setSubmitError(null)
    try {
      await onSubmit(toAccountPayload(values, account?.isActive ?? true))
    } catch (err) {
      setSubmitError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field label="Account name" error={errors.name}>
        <input type="text" maxLength={ACCOUNT_NAME_MAX_LENGTH + 20} {...bind('name')} className={inputClass(errors.name)} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Account type" error={errors.type}>
          <select {...bind('type')} className={inputClass(errors.type)}>
            {Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </Field>
        <Field label="Currency" error={errors.currency}>
          <select {...bind('currency')} className={inputClass(errors.currency)}>
            {SUPPORTED_CURRENCIES.map((currency) => (
              <option key={currency} value={currency}>{currency}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Opening balance" error={errors.openingBalance}>
        <input type="number" inputMode="decimal" step="0.01" min="0" {...bind('openingBalance')} className={inputClass(errors.openingBalance)} />
      </Field>

      <Field label="Description (optional)" error={errors.description}>
        <textarea rows={3} maxLength={ACCOUNT_DESCRIPTION_MAX_LENGTH + 50} {...bind('description')} className={inputClass(errors.description)} />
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
