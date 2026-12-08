import { format, parseISO } from 'date-fns'

const inr = (options) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', ...options })

export const formatCurrency = (value) => inr({ maximumFractionDigits: 2 }).format(value)

export const formatCompactCurrency = (value) =>
  inr({ notation: 'compact', maximumFractionDigits: 1 }).format(value)

export const formatDate = (isoDate) => format(parseISO(isoDate), 'MMM d, yyyy')
