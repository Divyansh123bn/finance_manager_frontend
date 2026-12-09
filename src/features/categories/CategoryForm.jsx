import { useState } from 'react'
import FormField from '../../components/ui/FormField'
import { inputClass } from '../../components/ui/inputClass'
import {
  CATEGORY_NAME_MAX_LENGTH,
  getEmptyCategoryValues,
  toCategoryFormValues,
  toCategoryPayload,
  validateCategory,
} from '../../models/category'
import { TRANSACTION_TYPE_LABELS } from '../../models/transaction'
import { getErrorMessage } from '../../services/apiClient'

// typeLocked: a category that is already used cannot change between income and expense.
export default function CategoryForm({ category, defaultType, categories, typeLocked = false, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => (category ? toCategoryFormValues(category) : getEmptyCategoryValues(defaultType)))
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
    const validation = validateCategory(values, categories, category?.id)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSaving(true)
    setSubmitError(null)
    try {
      await onSubmit(toCategoryPayload(values))
    } catch (err) {
      setSubmitError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField label="Category name" error={errors.name}>
        <input type="text" maxLength={CATEGORY_NAME_MAX_LENGTH + 20} autoFocus {...bind('name')} className={inputClass(errors.name)} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Type" error={errors.type} hint={typeLocked ? 'In use, so the type cannot change.' : undefined}>
          <select {...bind('type')} disabled={typeLocked} className={inputClass(errors.type)}>
            {Object.entries(TRANSACTION_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Colour" error={errors.color}>
          <input type="color" {...bind('color')} className="h-10 w-full cursor-pointer rounded-lg border border-navy-200 bg-surface p-1" />
        </FormField>
      </div>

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
