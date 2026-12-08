import { addDays, addMonths, addWeeks, addYears, format, parseISO } from 'date-fns'

export const FREQUENCIES = {
  DAILY: 'DAILY',
  WEEKLY: 'WEEKLY',
  MONTHLY: 'MONTHLY',
  QUARTERLY: 'QUARTERLY',
  YEARLY: 'YEARLY',
}

export const RECURRING_STATUS = { ACTIVE: 'ACTIVE', PAUSED: 'PAUSED', COMPLETED: 'COMPLETED' }

const DATE_FORMAT = 'yyyy-MM-dd'
const MAX_STEPS = 20000
const MAX_CATCH_UP = 366

// Average number of occurrences per month, used for "monthly equivalent" totals.
const OCCURRENCES_PER_MONTH = { DAILY: 365 / 12, WEEKLY: 52 / 12, MONTHLY: 1, QUARTERLY: 1 / 3, YEARLY: 1 / 12 }

export const monthlyEquivalent = (amount, frequency) => Math.round(amount * (OCCURRENCES_PER_MONTH[frequency] ?? 0) * 100) / 100

/**
 * The n-th occurrence is always computed from the START date (not from the previous occurrence),
 * so a monthly schedule starting on the 31st gives Jan 31, Feb 28, Mar 31 instead of drifting to the 28th.
 */
export function occurrenceDate(startDate, frequency, index) {
  const start = parseISO(startDate)
  const date = {
    DAILY: () => addDays(start, index),
    WEEKLY: () => addWeeks(start, index),
    MONTHLY: () => addMonths(start, index),
    QUARTERLY: () => addMonths(start, index * 3),
    YEARLY: () => addYears(start, index),
  }[frequency]
  return format(date(), DATE_FORMAT)
}

export function firstOccurrenceOnOrAfter(startDate, frequency, date) {
  for (let i = 0; i < MAX_STEPS; i += 1) {
    const candidate = occurrenceDate(startDate, frequency, i)
    if (candidate >= date) return candidate
  }
  return null
}

export const firstOccurrenceAfter = (startDate, frequency, date) =>
  firstOccurrenceOnOrAfter(startDate, frequency, format(addDays(parseISO(date), 1), DATE_FORMAT))

/**
 * Next due date and status for a schedule, given the last occurrence already generated (or null).
 * COMPLETED (with no next date) once the next occurrence would fall after the end date.
 */
export function computeSchedule({ startDate, endDate, frequency }, lastGeneratedDate = null) {
  const next = lastGeneratedDate ? firstOccurrenceAfter(startDate, frequency, lastGeneratedDate) : startDate
  if (!next || (endDate && next > endDate)) return { nextDueDate: null, status: RECURRING_STATUS.COMPLETED }
  return { nextDueDate: next, status: RECURRING_STATUS.ACTIVE }
}

// Resuming skips whatever was missed while paused and continues from the next occurrence on/after today.
export function resumeSchedule(recurring, today) {
  const next = firstOccurrenceOnOrAfter(recurring.startDate, recurring.frequency, today)
  if (!next || (recurring.endDate && next > recurring.endDate)) {
    return { nextDueDate: null, status: RECURRING_STATUS.COMPLETED }
  }
  return { nextDueDate: next, status: RECURRING_STATUS.ACTIVE }
}

// Occurrences that are due (on or before today and not after the end date), never future ones.
export function getDueOccurrences(recurring, today) {
  const dates = []
  let next = recurring.nextDueDate
  while (next && next <= today && (!recurring.endDate || next <= recurring.endDate) && dates.length < MAX_CATCH_UP) {
    dates.push(next)
    next = firstOccurrenceAfter(recurring.startDate, recurring.frequency, next)
  }
  return { dates, nextDueDate: next }
}

// Upcoming (not yet generated) occurrences of active items within [from, to], soonest first.
export function getUpcomingOccurrences(recurringList, from, to, perItemLimit = 12) {
  const result = []
  for (const r of recurringList) {
    if (r.status !== RECURRING_STATUS.ACTIVE || !r.nextDueDate) continue
    let date = r.nextDueDate < from ? firstOccurrenceOnOrAfter(r.startDate, r.frequency, from) : r.nextDueDate
    for (let n = 0; date && date <= to && (!r.endDate || date <= r.endDate) && n < perItemLimit; n += 1) {
      result.push({ recurring: r, date })
      date = firstOccurrenceAfter(r.startDate, r.frequency, date)
    }
  }
  return result.sort((a, b) => a.date.localeCompare(b.date))
}

export const recurringOccurrenceKey = (recurringId, date) => `recurring:${recurringId}:${date}`
export const billPaymentKey = (billId, dueDate) => `bill:${billId}:${dueDate}`
export const isRecurringTransaction = (t, recurringId) => Boolean(t.sourceKey?.startsWith(`recurring:${recurringId}:`))
export const isBillPayment = (t) => Boolean(t.sourceKey?.startsWith('bill:'))

// Full record for create/edit: schedule fields are derived, and a paused item stays paused when edited.
export function buildRecurringRecord(payload, existing = null) {
  const lastGeneratedDate = existing?.lastGeneratedDate ?? null
  const schedule = computeSchedule(payload, lastGeneratedDate)
  const paused = existing?.status === RECURRING_STATUS.PAUSED && schedule.status === RECURRING_STATUS.ACTIVE
  return { ...payload, ...schedule, status: paused ? RECURRING_STATUS.PAUSED : schedule.status, lastGeneratedDate }
}

// Active items only, as approximate monthly amounts.
export function summarizeRecurring(recurringList) {
  const active = recurringList.filter((r) => r.status === RECURRING_STATUS.ACTIVE)
  const monthly = (type) =>
    Math.round(active.filter((r) => r.type === type).reduce((sum, r) => sum + monthlyEquivalent(r.amount, r.frequency), 0) * 100) / 100
  return {
    incomePerMonth: monthly('INCOME'),
    expensePerMonth: monthly('EXPENSE'),
    activeCount: active.length,
    pausedCount: recurringList.filter((r) => r.status === RECURRING_STATUS.PAUSED).length,
  }
}
