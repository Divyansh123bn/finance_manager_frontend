export const BILL_FREQUENCY_LABELS = {
  ONE_TIME: 'One-time',
  WEEKLY: 'Weekly',
  MONTHLY: 'Monthly',
  QUARTERLY: 'Quarterly',
  YEARLY: 'Yearly',
}

export const BILL_PAYMENT_STATE = { PENDING: 'PENDING', PAID: 'PAID' }
export const BILL_NAME_MAX_LENGTH = 80
export const BILL_NOTES_MAX_LENGTH = 250

/**
 * Bill shape:
 * { id, name, amount, categoryId, accountId, dueDate (current cycle), startDate (schedule anchor),
 *   frequency, notes, status (PENDING|PAID), paidDate (one-time bills), createdAt, updatedAt }
 * Upcoming / Due soon / Overdue are derived from dueDate (utils/bills.js). Payments are normal expense
 * transactions carrying sourceKey "bill:<id>:<dueDate>".
 */

export const getEmptyBillValues = (today) => ({
  name: '',
  amount: '',
  categoryId: '',
  accountId: '',
  dueDate: today,
  frequency: 'ONE_TIME',
  notes: '',
})

export const toBillFormValues = (b) => ({
  name: b.name,
  amount: String(b.amount),
  categoryId: b.categoryId,
  accountId: b.accountId,
  dueDate: b.dueDate,
  frequency: b.frequency,
  notes: b.notes ?? '',
})

// startDate re-anchors the schedule to the chosen due date.
export const toBillPayload = (values) => ({
  name: values.name.trim(),
  amount: Number(values.amount),
  categoryId: values.categoryId,
  accountId: values.accountId,
  dueDate: values.dueDate,
  startDate: values.dueDate,
  frequency: values.frequency,
  notes: values.notes.trim(),
})

export function validateBill(values, accounts, categories) {
  const errors = {}
  const amount = Number(values.amount)

  if (!values.name.trim()) errors.name = 'Bill name is required'
  else if (values.name.trim().length > BILL_NAME_MAX_LENGTH) errors.name = `Name must be ${BILL_NAME_MAX_LENGTH} characters or fewer`

  if (values.amount === '' || !Number.isFinite(amount)) errors.amount = 'Amount is required'
  else if (amount <= 0) errors.amount = 'Amount must be greater than zero'

  const category = categories.find((c) => c.id === values.categoryId)
  if (!values.categoryId) errors.categoryId = 'Select a category'
  else if (!category || category.type !== 'EXPENSE') errors.categoryId = 'Select an expense category'

  const account = accounts.find((a) => a.id === values.accountId)
  if (!values.accountId) errors.accountId = 'Select an account'
  else if (!account || !account.isActive) errors.accountId = 'Select an active account'

  if (!values.dueDate) errors.dueDate = 'Due date is required'
  if (!Object.hasOwn(BILL_FREQUENCY_LABELS, values.frequency)) errors.frequency = 'Select a frequency'
  if (values.notes.trim().length > BILL_NOTES_MAX_LENGTH) errors.notes = `Notes must be ${BILL_NOTES_MAX_LENGTH} characters or fewer`
  return errors
}
