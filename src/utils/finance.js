import { format, parseISO } from 'date-fns'

const inr = (options, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, ...options })

export const formatCurrency = (value, currency) => inr({ maximumFractionDigits: 2 }, currency).format(value)

export const formatCompactCurrency = (value) =>
  inr({ notation: 'compact', maximumFractionDigits: 1 }).format(value)

export const formatDate = (isoDate) => format(parseISO(isoDate), 'MMM d, yyyy')

export const todayISO = () => format(new Date(), 'yyyy-MM-dd')
