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

// The backend decides "today" (bills due, goal dates, recurring generation) in its application time zone. Set
// VITE_APP_TIMEZONE to the same IANA zone (the backend's APP_TIMEZONE) so both agree whatever zone the browser is in;
// unset, the browser's own zone is used. Returns a Date whose local fields show that zone's wall-clock time.
const APP_TIMEZONE = import.meta.env.VITE_APP_TIMEZONE || undefined

export function appNow(timeZone = APP_TIMEZONE, instant = new Date()) {
  if (!timeZone) return instant
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(instant).map((p) => [p.type, p.value]),
  )
  return new Date(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second)
}

export const todayISO = () => format(appNow(), 'yyyy-MM-dd')
