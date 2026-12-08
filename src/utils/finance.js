import { format, parseISO } from 'date-fns'

const inr = (options) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', ...options })

export const formatCurrency = (value) => inr({ maximumFractionDigits: 2 }).format(value)

export const formatCompactCurrency = (value) =>
  inr({ notation: 'compact', maximumFractionDigits: 1 }).format(value)

export const formatDate = (isoDate) => format(parseISO(isoDate), 'MMM d, yyyy')

export function validateTransaction(values) {
  const errors = {}
  const amount = Number(values.amount)
  if (values.amount === '' || Number.isNaN(amount) || amount <= 0) {
    errors.amount = 'Enter an amount greater than 0'
  }
  if (!values.description.trim()) errors.description = 'Description is required'
  if (!values.categoryId) errors.categoryId = 'Select a category'
  if (!values.accountId) errors.accountId = 'Select an account'
  if (!values.date) errors.date = 'Date is required'
  return errors
}
