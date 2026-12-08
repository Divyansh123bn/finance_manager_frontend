import { TRANSACTION_TYPES } from './transaction'

export const RECURRING_FREQUENCY_LABELS = {
  DAILY: 'Daily',
  WEEKLY: 'Weekly',
  MONTHLY: 'Monthly',
  QUARTERLY: 'Quarterly',
  YEARLY: 'Yearly',
}

export const RECURRING_TITLE_MAX_LENGTH = 100
export const RECURRING_DESCRIPTION_MAX_LENGTH = 250

/**
 * Recurring transaction shape:
 * { id, title, description, amount, type (INCOME|EXPENSE), categoryId, accountId,
 *   frequency, startDate, endDate (nullable), nextDueDate (null when completed),
 *   lastGeneratedDate (nullable), status (ACTIVE|PAUSED|COMPLETED), createdAt, updatedAt }
 * Generated transactions are normal transactions carrying sourceKey "recurring:<id>:<date>".
 */

export const getEmptyRecurringValues = (today) => ({
  type: TRANSACTION_TYPES.EXPENSE,
  title: '',
  description: '',
  amount: '',
  categoryId: '',
  accountId: '',
  frequency: 'MONTHLY',
  startDate: today,
  endDate: '',
})

export const toRecurringFormValues = (r) => ({
  type: r.type,
  title: r.title,
  description: r.description ?? '',
  amount: String(r.amount),
  categoryId: r.categoryId,
  accountId: r.accountId,
  frequency: r.frequency,
  startDate: r.startDate,
  endDate: r.endDate ?? '',
})

export const toRecurringPayload = (values) => ({
  type: values.type,
  title: values.title.trim(),
  description: values.description.trim(),
  amount: Number(values.amount),
  categoryId: values.categoryId,
  accountId: values.accountId,
  frequency: values.frequency,
  startDate: values.startDate,
  endDate: values.endDate || null,
})

export function validateRecurring(values, accounts, categories) {
  const errors = {}
  const amount = Number(values.amount)

  if (!values.title.trim()) errors.title = 'Title is required'
  else if (values.title.trim().length > RECURRING_TITLE_MAX_LENGTH) {
    errors.title = `Title must be ${RECURRING_TITLE_MAX_LENGTH} characters or fewer`
  }
  if (values.description.trim().length > RECURRING_DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must be ${RECURRING_DESCRIPTION_MAX_LENGTH} characters or fewer`
  }

  if (values.amount === '' || !Number.isFinite(amount)) errors.amount = 'Amount is required'
  else if (amount <= 0) errors.amount = 'Amount must be greater than zero'

  const category = categories.find((c) => c.id === values.categoryId)
  if (!values.categoryId) errors.categoryId = 'Select a category'
  else if (!category || category.type !== values.type) errors.categoryId = 'Category must match the transaction type'

  const account = accounts.find((a) => a.id === values.accountId)
  if (!values.accountId) errors.accountId = 'Select an account'
  else if (!account || !account.isActive) errors.accountId = 'Select an active account'

  if (!Object.hasOwn(RECURRING_FREQUENCY_LABELS, values.frequency)) errors.frequency = 'Select a frequency'
  if (!values.startDate) errors.startDate = 'Start date is required'
  if (values.endDate && values.startDate && values.endDate < values.startDate) {
    errors.endDate = 'End date must be on or after the start date'
  }
  return errors
}
