export const ACCOUNT_TYPES = { BANK: 'BANK', CASH: 'CASH', WALLET: 'WALLET' }

export const ACCOUNT_TYPE_LABELS = { BANK: 'Bank account', CASH: 'Cash', WALLET: 'Wallet' }

export const DEFAULT_CURRENCY = 'INR'
export const SUPPORTED_CURRENCIES = [DEFAULT_CURRENCY]

export const ACCOUNT_NAME_MAX_LENGTH = 50
export const ACCOUNT_DESCRIPTION_MAX_LENGTH = 200

/**
 * Account shape: { id, name, type, openingBalance, currency, description, isActive, createdAt, updatedAt }
 * The current balance is never stored; it is derived in utils/accounts.js
 * (opening balance + income - expenses + transfers in - transfers out).
 */

export const getEmptyAccountValues = () => ({
  name: '',
  type: ACCOUNT_TYPES.BANK,
  openingBalance: '0',
  currency: DEFAULT_CURRENCY,
  description: '',
})

export const toAccountFormValues = (account) => ({
  name: account.name,
  type: account.type,
  openingBalance: String(account.openingBalance),
  currency: account.currency,
  description: account.description ?? '',
})

export const toAccountPayload = (values, isActive = true) => ({
  name: values.name.trim(),
  type: values.type,
  openingBalance: Number(values.openingBalance),
  currency: values.currency,
  description: values.description.trim(),
  isActive,
})

export function validateAccount(values, existingAccounts, editingId = null) {
  const errors = {}
  const name = values.name.trim()
  const openingBalance = Number(values.openingBalance)

  if (!name) errors.name = 'Account name is required'
  else if (name.length > ACCOUNT_NAME_MAX_LENGTH) {
    errors.name = `Name must be ${ACCOUNT_NAME_MAX_LENGTH} characters or fewer`
  } else if (existingAccounts.some((a) => a.id !== editingId && a.name.trim().toLowerCase() === name.toLowerCase())) {
    errors.name = 'An account with this name already exists'
  }

  if (!Object.hasOwn(ACCOUNT_TYPES, values.type)) errors.type = 'Select an account type'

  if (values.openingBalance === '' || !Number.isFinite(openingBalance)) {
    errors.openingBalance = 'Opening balance is required'
  } else if (openingBalance < 0) {
    errors.openingBalance = 'Opening balance cannot be negative'
  }

  if (!SUPPORTED_CURRENCIES.includes(values.currency)) errors.currency = 'Unsupported currency'

  if (values.description.trim().length > ACCOUNT_DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must be ${ACCOUNT_DESCRIPTION_MAX_LENGTH} characters or fewer`
  }
  return errors
}
