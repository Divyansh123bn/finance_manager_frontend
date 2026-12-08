export const GOAL_CATEGORIES = {
  EMERGENCY_FUND: 'Emergency Fund',
  ELECTRONICS: 'Electronics',
  VEHICLE: 'Vehicle',
  VACATION: 'Vacation',
  EDUCATION: 'Education',
  HOUSING: 'House Down Payment',
  GENERAL: 'General Savings',
}
export const GOAL_PRIORITIES = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High' }
export const GOAL_STATUS = { ACTIVE: 'ACTIVE', COMPLETED: 'COMPLETED', PAUSED: 'PAUSED' }
export const CONTRIBUTION_TYPES = { CONTRIBUTION: 'CONTRIBUTION', WITHDRAWAL: 'WITHDRAWAL' }

export const GOAL_NAME_MAX_LENGTH = 60
export const GOAL_DESCRIPTION_MAX_LENGTH = 250
export const NOTES_MAX_LENGTH = 200

/**
 * Goal: { id, name, description, targetAmount, targetDate, category, priority, status,
 *         accountId (optional default account), completedDate, createdAt, updatedAt }
 * The saved amount is NOT stored: it is derived from the goal's contributions (utils/goals.js).
 *
 * Contribution: { id, goalId, amount, type (CONTRIBUTION|WITHDRAWAL), date, accountId (optional),
 *                 notes, requestId, createdAt, updatedAt }
 * An entry with an accountId moves money out of (contribution) or into (withdrawal) that account.
 * Entries are not transactions, so they never count as income or expenses.
 */

export const getEmptyGoalValues = () => ({
  name: '',
  description: '',
  targetAmount: '',
  currentAmount: '0',
  targetDate: '',
  category: 'GENERAL',
  priority: 'MEDIUM',
  accountId: '',
})

export const toGoalFormValues = (goal) => ({
  name: goal.name,
  description: goal.description ?? '',
  targetAmount: String(goal.targetAmount),
  currentAmount: '0',
  targetDate: goal.targetDate,
  category: goal.category,
  priority: goal.priority,
  accountId: goal.accountId ?? '',
})

export const toGoalPayload = (values) => ({
  name: values.name.trim(),
  description: values.description.trim(),
  targetAmount: Number(values.targetAmount),
  targetDate: values.targetDate,
  category: values.category,
  priority: values.priority,
  accountId: values.accountId || null,
})

// isNew: the starting saved amount can only be entered when creating; afterwards use contributions.
export function validateGoal(values, { isNew, today }) {
  const errors = {}
  const target = Number(values.targetAmount)
  const current = Number(values.currentAmount)

  if (!values.name.trim()) errors.name = 'Goal name is required'
  else if (values.name.trim().length > GOAL_NAME_MAX_LENGTH) errors.name = `Name must be ${GOAL_NAME_MAX_LENGTH} characters or fewer`
  if (values.description.trim().length > GOAL_DESCRIPTION_MAX_LENGTH) {
    errors.description = `Description must be ${GOAL_DESCRIPTION_MAX_LENGTH} characters or fewer`
  }

  if (values.targetAmount === '' || !Number.isFinite(target)) errors.targetAmount = 'Target amount is required'
  else if (target <= 0) errors.targetAmount = 'Target amount must be greater than zero'

  if (isNew) {
    if (values.currentAmount === '' || !Number.isFinite(current) || current < 0) errors.currentAmount = 'Enter 0 or a positive amount'
    else if (!errors.targetAmount && current > target) errors.currentAmount = 'Saved amount cannot exceed the target'
  }

  if (!values.targetDate) errors.targetDate = 'Target date is required'
  else if (isNew && values.targetDate <= today) errors.targetDate = 'Target date must be in the future'

  if (!Object.hasOwn(GOAL_CATEGORIES, values.category)) errors.category = 'Select a category'
  if (!Object.hasOwn(GOAL_PRIORITIES, values.priority)) errors.priority = 'Select a priority'
  return errors
}

export const getEmptyContributionValues = ({ today, accountId = '' }) => ({
  amount: '',
  date: today,
  accountId,
  notes: '',
})

export const toContributionFormValues = (entry) => ({
  amount: String(entry.amount),
  date: entry.date,
  accountId: entry.accountId ?? '',
  notes: entry.notes ?? '',
})

export const toContributionPayload = (values, type) => ({
  type,
  amount: Number(values.amount),
  date: values.date,
  accountId: values.accountId || null,
  notes: values.notes.trim(),
})

export function validateContribution(values, today) {
  const errors = {}
  const amount = Number(values.amount)

  if (values.amount === '' || !Number.isFinite(amount)) errors.amount = 'Amount is required'
  else if (amount <= 0) errors.amount = 'Amount must be greater than zero'

  if (!values.date) errors.date = 'Date is required'
  else if (values.date > today) errors.date = 'Date cannot be in the future'

  if (values.notes.trim().length > NOTES_MAX_LENGTH) errors.notes = `Notes must be ${NOTES_MAX_LENGTH} characters or fewer`
  return errors
}
