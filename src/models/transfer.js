import { formatCurrency } from '../utils/finance'

export const TRANSFER_DESCRIPTION_MAX_LENGTH = 200

/**
 * Transfer shape: { id, fromAccountId, toAccountId, amount, date (yyyy-MM-dd), description, createdAt, updatedAt }
 * Transfers are stored separately from transactions so they can never be counted as income or expenses.
 */

export const getEmptyTransferValues = (today, fromAccountId = '') => ({
  fromAccountId,
  toAccountId: '',
  amount: '',
  date: today,
  description: '',
})

export const toTransferPayload = (values) => ({
  fromAccountId: values.fromAccountId,
  toAccountId: values.toAccountId,
  amount: Number(values.amount),
  date: values.date,
  description: values.description.trim(),
})

// `balances` is the Map produced by calculateAccountBalances.
export function validateTransfer(values, accounts, balances) {
  const errors = {}
  const from = accounts.find((a) => a.id === values.fromAccountId)
  const to = accounts.find((a) => a.id === values.toAccountId)
  const amount = Number(values.amount)

  if (!values.fromAccountId) errors.fromAccountId = 'Select a source account'
  else if (!from) errors.fromAccountId = 'Source account does not exist'
  else if (!from.isActive) errors.fromAccountId = 'Source account is archived'

  if (!values.toAccountId) errors.toAccountId = 'Select a destination account'
  else if (!to) errors.toAccountId = 'Destination account does not exist'
  else if (!to.isActive) errors.toAccountId = 'Destination account is archived'
  else if (values.toAccountId === values.fromAccountId) {
    errors.toAccountId = 'Source and destination must be different'
  }

  if (values.amount === '' || !Number.isFinite(amount)) errors.amount = 'Amount is required'
  else if (amount <= 0) errors.amount = 'Amount must be greater than zero'
  else if (from && !errors.fromAccountId) {
    const available = balances.get(from.id)?.balance ?? 0
    if (amount > available) {
      errors.amount = `Insufficient balance. Available: ${formatCurrency(available, from.currency)}`
    }
  }

  if (!values.date) errors.date = 'Date is required'

  if (values.description.trim().length > TRANSFER_DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must be ${TRANSFER_DESCRIPTION_MAX_LENGTH} characters or fewer`
  }
  return errors
}
