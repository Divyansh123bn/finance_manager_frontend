import { format, parseISO } from 'date-fns'
import { CURRENCIES, DATE_FORMATS } from '../settings/settingsModel'
import { getSettings } from '../settings/settingsStore'

// All display formatting reads the user's regional settings. Amounts themselves are never converted.
const formatters = new Map()

function numberFormatter(options) {
  const { currency } = getSettings().regional
  const key = `${currency}|${options.notation ?? 'standard'}`
  if (!formatters.has(key)) {
    formatters.set(key, new Intl.NumberFormat(CURRENCIES[currency].locale, { style: 'currency', currency, ...options }))
  }
  return formatters.get(key)
}

export const currencyCode = () => getSettings().regional.currency

export const formatCurrency = (value) => numberFormatter({ maximumFractionDigits: 2 }).format(value)

export const formatCompactCurrency = (value) => numberFormatter({ notation: 'compact', maximumFractionDigits: 1 }).format(value)

export const formatDate = (isoDate) => format(parseISO(isoDate), DATE_FORMATS[getSettings().regional.dateFormat].pattern)

export const todayISO = () => format(new Date(), 'yyyy-MM-dd')
