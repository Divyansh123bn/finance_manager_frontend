import { ACCOUNT_TYPES, DEFAULT_CURRENCY } from '../models/account'
import { isValid, parseISO } from 'date-fns'
import { BILL_FREQUENCY_LABELS, BILL_PAYMENT_STATE } from '../models/bill'
import { CONTRIBUTION_TYPES, GOAL_CATEGORIES, GOAL_PRIORITIES, GOAL_STATUS } from '../models/goal'
import { BUDGET_PERIODS, DEFAULT_ALERT_THRESHOLD, getBudgetRange } from '../models/budget'
import { computeSchedule, FREQUENCIES, RECURRING_STATUS } from '../utils/recurrence'
import { TRANSACTION_STATUS, TRANSACTION_TYPES } from '../models/transaction'

// Runs on every localStorage read: upgrades records written by older versions of the app and
// drops records that are unusable (they would otherwise poison balance calculations with NaN).
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const hasId = (value) => isRecord(value) && typeof value.id === 'string' && value.id !== ''
const text = (value, fallback = '') => (typeof value === 'string' ? value : fallback)
const timestamps = (raw) => {
  const createdAt = text(raw.createdAt) || new Date().toISOString()
  return { createdAt, updatedAt: text(raw.updatedAt) || createdAt }
}

function normalizeAccount(raw) {
  if (!hasId(raw)) return null
  const type = text(raw.type).toUpperCase()
  const openingBalance = Number(raw.openingBalance)
  return {
    id: raw.id,
    name: text(raw.name).trim() || 'Unnamed account',
    type: Object.hasOwn(ACCOUNT_TYPES, type) ? type : ACCOUNT_TYPES.BANK,
    openingBalance: Number.isFinite(openingBalance) ? openingBalance : 0,
    currency: text(raw.currency) || DEFAULT_CURRENCY,
    description: text(raw.description),
    isActive: raw.isActive !== false,
    ...timestamps(raw),
  }
}

function normalizeTransaction(raw) {
  if (!hasId(raw)) return null
  const type = text(raw.type).toUpperCase()
  const amount = Number(raw.amount)
  if (!Object.hasOwn(TRANSACTION_TYPES, type) || !Number.isFinite(amount) || !text(raw.date)) return null
  return {
    ...raw,
    title: text(raw.title) || text(raw.description) || 'Untitled',
    amount,
    type,
    description: text(raw.description),
    status: text(raw.status) || TRANSACTION_STATUS.COMPLETED,
    ...timestamps(raw),
  }
}

function normalizeTransfer(raw) {
  if (!hasId(raw)) return null
  const amount = Number(raw.amount)
  if (!text(raw.fromAccountId) || !text(raw.toAccountId) || !Number.isFinite(amount) || !text(raw.date)) return null
  return { ...raw, amount, description: text(raw.description), ...timestamps(raw) }
}

// Number() turns '' and null into 0, which would let blank values pass as real numbers.
const toNumber = (value) =>
  typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN

function normalizeBudget(raw) {
  if (!hasId(raw)) return null
  const period = text(raw.period).toUpperCase()
  const amount = toNumber(raw.amount)
  const year = toNumber(raw.year)
  const isMonthly = period === BUDGET_PERIODS.MONTHLY
  const month = isMonthly ? toNumber(raw.month) : null
  const threshold = toNumber(raw.alertThreshold)

  const valid =
    text(raw.categoryId) &&
    Object.hasOwn(BUDGET_PERIODS, period) &&
    amount > 0 &&
    Number.isInteger(year) &&
    (!isMonthly || (Number.isInteger(month) && month >= 1 && month <= 12))
  if (!valid) return null

  return {
    id: raw.id,
    name: text(raw.name).trim() || 'Budget',
    categoryId: raw.categoryId,
    amount,
    period,
    month,
    year,
    ...getBudgetRange(period, month, year),
    alertThreshold: Number.isFinite(threshold) && threshold >= 1 && threshold <= 100 ? threshold : DEFAULT_ALERT_THRESHOLD,
    ...timestamps(raw),
  }
}

const isDateString = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && isValid(parseISO(value))
const dateOrNull = (value) => (isDateString(value) ? value : null)

function normalizeRecurring(raw) {
  if (!hasId(raw)) return null
  const type = text(raw.type).toUpperCase()
  const frequency = text(raw.frequency).toUpperCase()
  const amount = toNumber(raw.amount)
  if (
    !Object.hasOwn(TRANSACTION_TYPES, type) ||
    !Object.hasOwn(FREQUENCIES, frequency) ||
    !(amount > 0) ||
    !text(raw.categoryId) ||
    !text(raw.accountId) ||
    !isDateString(raw.startDate)
  ) {
    return null
  }

  const endDate = dateOrNull(raw.endDate)
  const lastGeneratedDate = dateOrNull(raw.lastGeneratedDate)
  const schedule = computeSchedule({ startDate: raw.startDate, endDate, frequency }, lastGeneratedDate)
  const status = Object.hasOwn(RECURRING_STATUS, text(raw.status)) ? raw.status : RECURRING_STATUS.ACTIVE
  const completed = schedule.status === RECURRING_STATUS.COMPLETED

  return {
    id: raw.id,
    title: text(raw.title).trim() || 'Untitled',
    description: text(raw.description),
    amount,
    type,
    categoryId: raw.categoryId,
    accountId: raw.accountId,
    frequency,
    startDate: raw.startDate,
    endDate,
    lastGeneratedDate,
    nextDueDate: completed ? null : dateOrNull(raw.nextDueDate) ?? schedule.nextDueDate,
    status: completed ? RECURRING_STATUS.COMPLETED : status === RECURRING_STATUS.COMPLETED ? RECURRING_STATUS.ACTIVE : status,
    ...timestamps(raw),
  }
}

function normalizeBill(raw) {
  if (!hasId(raw)) return null
  const frequency = text(raw.frequency).toUpperCase()
  const amount = toNumber(raw.amount)
  if (!Object.hasOwn(BILL_FREQUENCY_LABELS, frequency) || !(amount > 0) || !text(raw.categoryId) || !text(raw.accountId) || !isDateString(raw.dueDate)) {
    return null
  }
  return {
    id: raw.id,
    name: text(raw.name).trim() || 'Untitled bill',
    amount,
    categoryId: raw.categoryId,
    accountId: raw.accountId,
    dueDate: raw.dueDate,
    startDate: dateOrNull(raw.startDate) ?? raw.dueDate,
    frequency,
    notes: text(raw.notes),
    status: raw.status === BILL_PAYMENT_STATE.PAID ? BILL_PAYMENT_STATE.PAID : BILL_PAYMENT_STATE.PENDING,
    paidDate: dateOrNull(raw.paidDate),
    ...timestamps(raw),
  }
}

function normalizeGoal(raw) {
  if (!hasId(raw)) return null
  const target = toNumber(raw.targetAmount)
  if (!(target > 0) || !isDateString(raw.targetDate)) return null
  const category = text(raw.category).toUpperCase()
  const priority = text(raw.priority).toUpperCase()
  const status = text(raw.status).toUpperCase()
  return {
    id: raw.id,
    name: text(raw.name).trim() || 'Untitled goal',
    description: text(raw.description),
    targetAmount: target,
    targetDate: raw.targetDate,
    category: Object.hasOwn(GOAL_CATEGORIES, category) ? category : 'GENERAL',
    priority: Object.hasOwn(GOAL_PRIORITIES, priority) ? priority : 'MEDIUM',
    status: Object.hasOwn(GOAL_STATUS, status) ? status : GOAL_STATUS.ACTIVE,
    accountId: text(raw.accountId) || null,
    completedDate: dateOrNull(raw.completedDate),
    ...timestamps(raw),
  }
}

function normalizeContribution(raw) {
  if (!hasId(raw)) return null
  const type = text(raw.type).toUpperCase()
  const amount = toNumber(raw.amount)
  if (!text(raw.goalId) || !Object.hasOwn(CONTRIBUTION_TYPES, type) || !(amount > 0) || !isDateString(raw.date)) return null
  return {
    id: raw.id,
    goalId: raw.goalId,
    type,
    amount,
    date: raw.date,
    accountId: text(raw.accountId) || null,
    notes: text(raw.notes),
    requestId: text(raw.requestId) || null,
    ...timestamps(raw),
  }
}

const normalizers = {
  goals: normalizeGoal,
  contributions: normalizeContribution,
  recurring: normalizeRecurring,
  bills: normalizeBill,
  accounts: normalizeAccount,
  transactions: normalizeTransaction,
  transfers: normalizeTransfer,
  budgets: normalizeBudget,
}

export function normalizeCollection(name, items) {
  const normalize = normalizers[name] ?? ((raw) => (hasId(raw) ? raw : null))
  return items.map(normalize).filter(Boolean)
}
