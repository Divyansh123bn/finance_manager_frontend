import { format } from 'date-fns'
import { useState } from 'react'
import { getErrorMessage } from '../../services/apiClient'
import { validateTransaction } from '../../utils/finance'

const inputClass = (hasError) =>
  `w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
    hasError ? 'border-red-400' : 'border-slate-300'
  }`

function Field({ label, error, children }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <div className="mt-1">{children}</div>
      {error && <p className="mt-1 text-xs font-normal text-red-600">{error}</p>}
    </label>
  )
}

export default function TransactionForm({ initial, categories, accounts, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => ({
    type: initial?.type ?? 'expense',
    amount: initial?.amount?.toString() ?? '',
    description: initial?.description ?? '',
    categoryId: initial?.categoryId ?? '',
    accountId: initial?.accountId ?? '',
    date: initial?.date ?? format(new Date(), 'yyyy-MM-dd'),
  }))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [saving, setSaving] = useState(false)

  const availableCategories = categories.filter((c) => c.type === values.type)

  const setField = (name) => (event) => {
    const value = event.target.value
    setValues((prev) => ({ ...prev, [name]: value, ...(name === 'type' && { categoryId: '' }) }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validation = validateTransaction(values)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSaving(true)
    setSubmitError(null)
    try {
      await onSubmit({ ...values, amount: Number(values.amount), description: values.description.trim() })
    } catch (err) {
      setSubmitError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
        {['expense', 'income'].map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setField('type')({ target: { value: type } })}
            className={`rounded-md py-1.5 text-sm font-medium capitalize ${
              values.type === type ? 'bg-white shadow-sm' : 'text-slate-500'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount" error={errors.amount}>
          <input type="number" step="0.01" min="0" value={values.amount} onChange={setField('amount')} className={inputClass(errors.amount)} />
        </Field>
        <Field label="Date" error={errors.date}>
          <input type="date" value={values.date} onChange={setField('date')} className={inputClass(errors.date)} />
        </Field>
      </div>

      <Field label="Description" error={errors.description}>
        <input type="text" value={values.description} onChange={setField('description')} className={inputClass(errors.description)} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" error={errors.categoryId}>
          <select value={values.categoryId} onChange={setField('categoryId')} className={inputClass(errors.categoryId)}>
            <option value="">Select...</option>
            {availableCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Account" error={errors.accountId}>
          <select value={values.accountId} onChange={setField('accountId')} className={inputClass(errors.accountId)}>
            <option value="">Select...</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </Field>
      </div>

      {submitError && <p role="alert" className="text-sm text-red-600">{submitError}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60">
          {saving ? 'Saving...' : initial ? 'Save changes' : 'Add transaction'}
        </button>
      </div>
    </form>
  )
}
