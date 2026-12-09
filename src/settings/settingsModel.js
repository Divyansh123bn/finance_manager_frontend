export const THEMES = { light: 'Light', dark: 'Dark', system: 'System default' }

// Display currency only: changing it never converts stored amounts. The locale drives number grouping.
export const CURRENCIES = {
  INR: { label: 'Indian Rupee (INR)', locale: 'en-IN' },
  USD: { label: 'US Dollar (USD)', locale: 'en-US' },
  EUR: { label: 'Euro (EUR)', locale: 'en-IE' },
  GBP: { label: 'British Pound (GBP)', locale: 'en-GB' },
  JPY: { label: 'Japanese Yen (JPY)', locale: 'ja-JP' },
  AED: { label: 'UAE Dirham (AED)', locale: 'en-AE' },
}

export const DATE_FORMATS = {
  'DD/MM/YYYY': { label: 'DD/MM/YYYY', pattern: 'dd/MM/yyyy' },
  'MM/DD/YYYY': { label: 'MM/DD/YYYY', pattern: 'MM/dd/yyyy' },
  'YYYY-MM-DD': { label: 'YYYY-MM-DD', pattern: 'yyyy-MM-dd' },
}

export const WEEK_STARTS = { 0: 'Sunday', 1: 'Monday' }
export const DASHBOARD_RANGES = { CURRENT_MONTH: 'Current month', PREVIOUS_MONTH: 'Previous month' }
export const TRANSACTION_SORTS = { newest: 'Newest first', oldest: 'Oldest first', highest: 'Highest amount', lowest: 'Lowest amount' }
export const DENSITIES = { comfortable: 'Comfortable', compact: 'Compact' }

export const LANDING_PAGES = {
  '/': 'Dashboard',
  '/transactions': 'Transactions',
  '/accounts': 'Accounts',
  '/budgets': 'Budgets',
  '/recurring': 'Recurring',
  '/bills': 'Bills',
  '/reports': 'Reports',
  '/goals': 'Financial Goals',
}

// In-app indicators only; nothing is sent to the browser or by email.
export const NOTIFICATION_OPTIONS = {
  billReminders: { label: 'Upcoming bill reminders', description: 'Show bills that are due soon on the dashboard.' },
  overdueBills: { label: 'Overdue bill alerts', description: 'Highlight unpaid bills past their due date.' },
  budgetWarnings: { label: 'Budget threshold warnings', description: 'Show warnings when spending nears or passes a budget.' },
  goalReminders: { label: 'Goal progress reminders', description: 'Show goals that need more monthly savings.' },
  recurringReminders: { label: 'Recurring transaction reminders', description: 'Show upcoming recurring occurrences.' },
}

export const DEFAULT_SETTINGS = {
  profile: { fullName: '', email: '', phone: '', avatarUrl: '' },
  appearance: { theme: 'system' },
  regional: { currency: 'INR', dateFormat: 'DD/MM/YYYY', weekStartsOn: 1 },
  notifications: Object.fromEntries(Object.keys(NOTIFICATION_OPTIONS).map((key) => [key, true])),
  preferences: { dashboardRange: 'CURRENT_MONTH', transactionSort: 'newest', landingPage: '/', density: 'comfortable' },
}

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const text = (value, fallback = '') => (typeof value === 'string' ? value.trim() : fallback)
const oneOf = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback)

/** Builds a complete, valid settings object from anything (missing, partial or corrupt data). */
export function normalizeSettings(raw) {
  const input = isRecord(raw) ? raw : {}
  const section = (name) => (isRecord(input[name]) ? input[name] : {})
  const { profile, appearance, regional, notifications, preferences } = DEFAULT_SETTINGS
  const pref = section('preferences')
  const reg = section('regional')

  return {
    profile: {
      fullName: text(section('profile').fullName, profile.fullName),
      email: text(section('profile').email, profile.email),
      phone: text(section('profile').phone, profile.phone),
      avatarUrl: text(section('profile').avatarUrl, profile.avatarUrl),
    },
    appearance: { theme: oneOf(section('appearance').theme, Object.keys(THEMES), appearance.theme) },
    regional: {
      currency: oneOf(reg.currency, Object.keys(CURRENCIES), regional.currency),
      dateFormat: oneOf(reg.dateFormat, Object.keys(DATE_FORMATS), regional.dateFormat),
      weekStartsOn: oneOf(Number(reg.weekStartsOn), [0, 1], regional.weekStartsOn),
    },
    notifications: Object.fromEntries(
      Object.keys(notifications).map((key) => [key, typeof section('notifications')[key] === 'boolean' ? section('notifications')[key] : notifications[key]]),
    ),
    preferences: {
      dashboardRange: oneOf(pref.dashboardRange, Object.keys(DASHBOARD_RANGES), preferences.dashboardRange),
      transactionSort: oneOf(pref.transactionSort, Object.keys(TRANSACTION_SORTS), preferences.transactionSort),
      landingPage: oneOf(pref.landingPage, Object.keys(LANDING_PAGES), preferences.landingPage),
      density: oneOf(pref.density, Object.keys(DENSITIES), preferences.density),
    },
  }
}

export const resolveTheme = (theme, prefersDark) => (theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme)

export const getInitials = (fullName) =>
  fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'FM'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateProfile(values) {
  const errors = {}
  const name = values.fullName.trim()
  const email = values.email.trim()
  const phone = values.phone.trim()
  const avatarUrl = values.avatarUrl.trim()

  if (!name) errors.fullName = 'Full name is required'
  else if (name.length > 80) errors.fullName = 'Name must be 80 characters or fewer'

  if (email && !EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address'
  else if (email.length > 120) errors.email = 'Email must be 120 characters or fewer'

  if (phone) {
    const digits = phone.replace(/\D/g, '')
    if (!/^\+?[0-9 ()-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
      errors.phone = 'Enter a valid phone number (7-15 digits)'
    }
  }

  if (avatarUrl) {
    try {
      const url = new URL(avatarUrl)
      if (!['http:', 'https:'].includes(url.protocol) || avatarUrl.length > 500) throw new Error('invalid')
    } catch {
      errors.avatarUrl = 'Enter a valid http(s) image URL'
    }
  }
  return errors
}
