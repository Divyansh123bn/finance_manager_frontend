export const TRANSACTION_TYPES = { INCOME: 'INCOME', EXPENSE: 'EXPENSE' }

export const TRANSACTION_TYPE_LABELS = { INCOME: 'Income', EXPENSE: 'Expense' }

export const TRANSACTION_STATUS = { COMPLETED: 'completed', PENDING: 'pending', FAILED: 'failed' }

export const TITLE_MAX_LENGTH = 100
export const DESCRIPTION_MAX_LENGTH = 250

/**
 * Transaction shape shared by the UI, services and (later) the REST API:
 * { id, title, amount, type, categoryId, accountId, date (yyyy-MM-dd),
 *   description, status, createdAt, updatedAt }
 * id, createdAt and updatedAt are assigned by the data source.
 */

export const getEmptyTransactionValues = (today) => ({
  type: TRANSACTION_TYPES.EXPENSE,
  title: '',
  amount: '',
  categoryId: '',
  accountId: '',
  date: today,
  description: '',
})

export const toFormValues = (transaction) => ({
  type: transaction.type,
  title: transaction.title,
  amount: String(transaction.amount),
  categoryId: transaction.categoryId,
  accountId: transaction.accountId,
  date: transaction.date,
  description: transaction.description ?? '',
})

export const toPayload = (values) => ({
  type: values.type,
  title: values.title.trim(),
  amount: Number(values.amount),
  categoryId: values.categoryId,
  accountId: values.accountId,
  date: values.date,
  description: values.description.trim(),
})

export function validateTransaction(values) {
  const errors = {}
  const amount = Number(values.amount)

  if (!values.title.trim()) errors.title = 'Title is required'
  else if (values.title.trim().length > TITLE_MAX_LENGTH) {
    errors.title = `Title must be ${TITLE_MAX_LENGTH} characters or fewer`
  }

  if (values.amount === '' || !Number.isFinite(amount)) errors.amount = 'Amount is required'
  else if (amount <= 0) errors.amount = 'Amount must be greater than zero'

  if (!values.categoryId) errors.categoryId = 'Select a category'
  if (!values.accountId) errors.accountId = 'Select an account'
  if (!values.date) errors.date = 'Date is required'

  if (values.description.trim().length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer`
  }
  return errors
}
