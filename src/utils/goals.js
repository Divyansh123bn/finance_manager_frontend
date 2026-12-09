import { appNow } from './finance'
import { addDays, differenceInCalendarDays, format, parseISO, subDays, subMonths } from 'date-fns'
import { CONTRIBUTION_TYPES, GOAL_PRIORITIES, GOAL_STATUS } from '../models/goal'
import { calculateAccountBalances } from './accounts'

export const GOAL_HEALTH = {
  ON_TRACK: 'ON_TRACK',
  AT_RISK: 'AT_RISK',
  COMPLETED: 'COMPLETED',
  PAUSED: 'PAUSED',
  INSUFFICIENT_DATA: 'INSUFFICIENT_DATA',
}
export const GOAL_HEALTH_LABELS = {
  ON_TRACK: 'On track',
  AT_RISK: 'At risk',
  COMPLETED: 'Completed',
  PAUSED: 'Paused',
  INSUFFICIENT_DATA: 'Not enough history',
}
export const GOAL_HEALTH_TONE = { ON_TRACK: 'success', AT_RISK: 'danger', COMPLETED: 'success', PAUSED: 'warning', INSUFFICIENT_DATA: 'neutral' }

const DATE_FORMAT = 'yyyy-MM-dd'
const DAYS_PER_MONTH = 30.4375
export const RECENT_WINDOW_DAYS = 90
const RECENT_WINDOW_MONTHS = 3
// An estimate needs at least this many contributions inside the recent window.
export const MIN_RECENT_CONTRIBUTIONS = 2

const round = (value) => Math.round(value * 100) / 100
const isContribution = (e) => e.type === CONTRIBUTION_TYPES.CONTRIBUTION
export const signedEntryAmount = (e) => (isContribution(e) ? e.amount : -e.amount)

export const getSavedAmount = (entries) => round(entries.reduce((sum, e) => sum + signedEntryAmount(e), 0))
export const entriesForGoal = (entries, goalId) => entries.filter((e) => e.goalId === goalId)

// Chronological order: date, then contributions before withdrawals on the same day, then creation time.
export const sortLedger = (entries) =>
  [...entries].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      Number(!isContribution(a)) - Number(!isContribution(b)) ||
      (a.createdAt ?? '').localeCompare(b.createdAt ?? ''),
  )

/** A goal's running saved amount must never go below zero at any point in time. */
export function getLedgerError(goalEntries) {
  let running = 0
  for (const e of sortLedger(goalEntries)) {
    running = round(running + signedEntryAmount(e))
    if (running < 0) return `The withdrawal on ${e.date} would exceed the amount saved at that time`
  }
  return null
}

/** An account must not be overdrawn by a goal change (an already-negative account may not get worse). */
export function getAccountEffectError(accounts, transactions, transfers, entriesBefore, entriesAfter) {
  const before = calculateAccountBalances(accounts, transactions, transfers, { goalEntries: entriesBefore })
  const after = calculateAccountBalances(accounts, transactions, transfers, { goalEntries: entriesAfter })
  for (const account of accounts) {
    const was = before.get(account.id).balance
    const now = after.get(account.id).balance
    if (now < 0 && now < was) return `${account.name} does not have enough balance for this change`
  }
  return null
}

export function calculateGoalProgress(goal, goalEntries, today) {
  const saved = getSavedAmount(goalEntries)
  const remaining = round(Math.max(0, goal.targetAmount - saved))
  const percent = goal.targetAmount > 0 ? (saved / goal.targetAmount) * 100 : 0
  const contributed = round(goalEntries.filter(isContribution).reduce((s, e) => s + e.amount, 0))
  const withdrawn = round(goalEntries.filter((e) => !isContribution(e)).reduce((s, e) => s + e.amount, 0))

  const windowStart = format(subDays(parseISO(today), RECENT_WINDOW_DAYS), DATE_FORMAT)
  const recent = goalEntries.filter((e) => e.date >= windowStart && e.date <= today)
  const recentContributions = recent.filter(isContribution).length
  const hasEnoughHistory = recentContributions >= MIN_RECENT_CONTRIBUTIONS
  const recentMonthlyRate = round(recent.reduce((s, e) => s + signedEntryAmount(e), 0) / RECENT_WINDOW_MONTHS)

  const monthsLeft = differenceInCalendarDays(parseISO(goal.targetDate), parseISO(today)) / DAYS_PER_MONTH
  const requiredMonthly = remaining === 0 ? 0 : round(monthsLeft <= 0 ? remaining : remaining / Math.max(1, monthsLeft))

  const estimatedCompletion =
    remaining > 0 && hasEnoughHistory && recentMonthlyRate > 0
      ? format(addDays(parseISO(today), Math.ceil((remaining / recentMonthlyRate) * DAYS_PER_MONTH)), DATE_FORMAT)
      : null

  return {
    goal, saved, remaining, percent, contributed, withdrawn, requiredMonthly, recentMonthlyRate,
    hasEnoughHistory, estimatedCompletion,
    health: getGoalHealth({ goal, remaining, hasEnoughHistory, recentMonthlyRate, estimatedCompletion }, today),
  }
}

// Never "on track" without enough contribution history to justify it.
function getGoalHealth({ goal, remaining, hasEnoughHistory, recentMonthlyRate, estimatedCompletion }, today) {
  if (goal.status === GOAL_STATUS.COMPLETED) return GOAL_HEALTH.COMPLETED
  if (goal.status === GOAL_STATUS.PAUSED) return GOAL_HEALTH.PAUSED
  if (remaining === 0) return GOAL_HEALTH.ON_TRACK
  if (goal.targetDate < today) return GOAL_HEALTH.AT_RISK
  if (!hasEnoughHistory) return GOAL_HEALTH.INSUFFICIENT_DATA
  if (recentMonthlyRate <= 0 || !estimatedCompletion) return GOAL_HEALTH.AT_RISK
  return estimatedCompletion <= goal.targetDate ? GOAL_HEALTH.ON_TRACK : GOAL_HEALTH.AT_RISK
}

export const buildGoalProgress = (goals, entries, today) =>
  goals.map((g) => calculateGoalProgress(g, entriesForGoal(entries, g.id), today))

// Targets, saved and remaining cover active goals; "allocated" is everything held across all goals.
export function summarizeGoals(progressList) {
  const active = progressList.filter((p) => p.goal.status === GOAL_STATUS.ACTIVE)
  return {
    activeCount: active.length,
    completedCount: progressList.filter((p) => p.goal.status === GOAL_STATUS.COMPLETED).length,
    totalTarget: round(active.reduce((s, p) => s + p.goal.targetAmount, 0)),
    totalSaved: round(active.reduce((s, p) => s + p.saved, 0)),
    totalRemaining: round(active.reduce((s, p) => s + p.remaining, 0)),
    totalAllocated: round(progressList.reduce((s, p) => s + p.saved, 0)),
  }
}

export function buildGoalInsights(progressList) {
  const active = progressList.filter((p) => p.goal.status === GOAL_STATUS.ACTIVE && p.remaining > 0)
  const shortfall = (p) => round(p.requiredMonthly - Math.max(0, p.recentMonthlyRate))
  return {
    closest: [...active].sort((a, b) => b.percent - a.percent).slice(0, 3),
    needMore: active
      .filter((p) => p.health === GOAL_HEALTH.AT_RISK)
      .map((p) => ({ ...p, shortfall: shortfall(p) }))
      .sort((a, b) => b.shortfall - a.shortfall),
    completed: progressList.filter((p) => p.goal.status === GOAL_STATUS.COMPLETED),
  }
}

// Contributed / withdrawn per month for the last N months, oldest first.
export function buildContributionTrend(entries, now = appNow(), months = 6) {
  const rows = []
  for (let i = months - 1; i >= 0; i -= 1) {
    const date = subMonths(now, i)
    const key = format(date, 'yyyy-MM')
    const inMonth = entries.filter((e) => e.date.startsWith(key))
    const contributed = round(inMonth.filter(isContribution).reduce((s, e) => s + e.amount, 0))
    const withdrawn = round(inMonth.filter((e) => !isContribution(e)).reduce((s, e) => s + e.amount, 0))
    rows.push({ key, month: format(date, 'MMM yy'), contributed, withdrawn, net: round(contributed - withdrawn) })
  }
  return rows
}

export const GOAL_SORT_OPTIONS = [
  { value: 'closest', label: 'Closest to completion' },
  { value: 'targetDate', label: 'Target date' },
  { value: 'priority', label: 'Priority' },
  { value: 'amount', label: 'Target amount' },
  { value: 'newest', label: 'Newest first' },
]

const PRIORITY_ORDER = Object.keys(GOAL_PRIORITIES).reverse() // HIGH, MEDIUM, LOW
const comparators = {
  closest: (a, b) => b.percent - a.percent,
  targetDate: (a, b) => a.goal.targetDate.localeCompare(b.goal.targetDate),
  priority: (a, b) => PRIORITY_ORDER.indexOf(a.goal.priority) - PRIORITY_ORDER.indexOf(b.goal.priority),
  amount: (a, b) => b.goal.targetAmount - a.goal.targetAmount,
  newest: (a, b) => b.goal.createdAt.localeCompare(a.goal.createdAt),
}

export function filterGoals(progressList, { search = '', status = 'ALL', priority = 'ALL', sort = 'closest' }) {
  const term = search.trim().toLowerCase()
  return progressList
    .filter((p) => !term || p.goal.name.toLowerCase().includes(term))
    .filter((p) => status === 'ALL' || p.goal.status === status)
    .filter((p) => priority === 'ALL' || p.goal.priority === priority)
    .sort(comparators[sort] ?? comparators.closest)
}
