import { useState } from 'react'
import { currencyCode } from '../../utils/finance'
import FormField from '../../components/ui/FormField'
import { inputClass } from '../../components/ui/inputClass'
import {
  BUDGET_NAME_MAX_LENGTH,
  BUDGET_PERIOD_LABELS,
  BUDGET_PERIODS,
  getEmptyBudgetValues,
  getYearOptions,
  MONTH_NAMES,
  toBudgetFormValues,
  toBudgetPayload,
  validateBudget,
} from '../../models/budget'
import { getErrorMessage } from '../../services/apiClient'

// defaults: { period, month, year } used to prefill a new budget from the page filter.
export default function BudgetForm({ budget, budgets, expenseCategories, defaults, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => (budget ? toBudgetFormValues(budget) : getEmptyBudgetValues(defaults)))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [saving, setSaving] = useState(false)

  const isMonthly = values.period === BUDGET_PERIODS.MONTHLY

  const bind = (name) => ({
    value: values[name],
    onChange: (event) => {
      setValues((prev) => ({ ...prev, [name]: event.target.value }))
      // Period, month, year and category together decide the duplicate check, so clear it with them.
      setErrors((prev) => ({ ...prev, [name]: undefined, categoryId: ['period', 'month', 'year'].includes(name) ? undefined : prev.categoryId }))
    },
  })

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validation = validateBudget(values, budgets, expenseCategories, budget?.id)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSaving(true)
    setSubmitError(null)
    try {
      await onSubmit(toBudgetPayload(values))
    } catch (err) {
      setSubmitError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField label="Budget name" error={errors.name}>
        <input type="text" maxLength={BUDGET_NAME_MAX_LENGTH + 20} {...bind('name')} className={inputClass(errors.name)} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Expense category" error={errors.categoryId}>
          <select {...bind('categoryId')} className={inputClass(errors.categoryId)}>
            <option value="">Select...</option>
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </FormField>
        <FormField label={`Budget amount (${currencyCode()})`} error={errors.amount}>
          <input type="number" inputMode="decimal" step="0.01" min="0" {...bind('amount')} className={inputClass(errors.amount)} />
        </FormField>
      </div>

      <div className={`grid gap-4 ${isMonthly ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        <FormField label="Period" error={errors.period}>
          <select {...bind('period')} className={inputClass(errors.period)}>
            {Object.entries(BUDGET_PERIOD_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </FormField>
        {isMonthly && (
          <FormField label="Month" error={errors.month}>
            <select {...bind('month')} className={inputClass(errors.month)}>
              {MONTH_NAMES.map((name, index) => (
                <option key={name} value={index + 1}>{name}</option>
              ))}
            </select>
          </FormField>
        )}
        <FormField label="Year" error={errors.year}>
          <select {...bind('year')} className={inputClass(errors.year)}>
            {getYearOptions(Number(values.year)).map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField
        label="Alert threshold (%)"
        error={errors.alertThreshold}
        hint="You will see a warning once spending reaches this share of the budget."
      >
        <input type="number" inputMode="numeric" step="1" min="1" max="100" {...bind('alertThreshold')} className={inputClass(errors.alertThreshold)} />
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
