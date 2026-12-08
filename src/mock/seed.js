import { addDays, format, startOfMonth, subMonths } from 'date-fns'
import { ACCOUNT_TYPES, DEFAULT_CURRENCY } from '../models/account'
import { BUDGET_PERIODS, DEFAULT_ALERT_THRESHOLD, getBudgetRange } from '../models/budget'
import { TRANSACTION_STATUS, TRANSACTION_TYPES } from '../models/transaction'

const MONTHS_OF_HISTORY = 12
const SEED_TIMESTAMP = new Date().toISOString()

// base + variance steps give each month slightly different, but deterministic, amounts.
// pendingWhenFuture: in the current month, items dated after today are shown as pending.
const monthlyTemplate = [
  { day: 1, type: TRANSACTION_TYPES.INCOME, categoryId: 'cat-salary', accountId: 'acc-checking', title: 'Monthly salary', base: 85000, variance: 0 },
  { day: 15, type: TRANSACTION_TYPES.INCOME, categoryId: 'cat-freelance', accountId: 'acc-checking', title: 'Freelance project', base: 12000, variance: 3000, everyOtherMonth: true },
  { day: 2, type: TRANSACTION_TYPES.EXPENSE, categoryId: 'cat-rent', accountId: 'acc-checking', title: 'Apartment rent', base: 22000, variance: 0 },
  { day: 5, type: TRANSACTION_TYPES.EXPENSE, categoryId: 'cat-food', accountId: 'acc-card', title: 'Groceries', base: 3800, variance: 350 },
  { day: 21, type: TRANSACTION_TYPES.EXPENSE, categoryId: 'cat-food', accountId: 'acc-card', title: 'Dinner out', base: 2200, variance: 400 },
  { day: 9, type: TRANSACTION_TYPES.EXPENSE, categoryId: 'cat-utilities', accountId: 'acc-checking', title: 'Electricity bill', base: 2400, variance: 250, pendingWhenFuture: true },
  { day: 10, type: TRANSACTION_TYPES.EXPENSE, categoryId: 'cat-transport', accountId: 'acc-card', title: 'Fuel and metro pass', base: 3000, variance: 300, pendingWhenFuture: true },
  { day: 14, type: TRANSACTION_TYPES.EXPENSE, categoryId: 'cat-entertainment', accountId: 'acc-card', title: 'Movies and streaming', base: 1800, variance: 500 },
  { day: 18, type: TRANSACTION_TYPES.EXPENSE, categoryId: 'cat-shopping', accountId: 'acc-card', title: 'Online shopping', base: 4500, variance: 1200 },
  { day: 25, type: TRANSACTION_TYPES.EXPENSE, categoryId: 'cat-others', accountId: 'acc-checking', title: 'Miscellaneous', base: 1500, variance: 400 },
]

function generateTransactions(now = new Date()) {
  const today = now.getDate()
  const transactions = []

  for (let offset = 0; offset < MONTHS_OF_HISTORY; offset += 1) {
    const monthStart = startOfMonth(subMonths(now, offset))

    monthlyTemplate.forEach((item, index) => {
      if (item.everyOtherMonth && offset % 2 === 1) return

      const isCurrentMonth = offset === 0
      const isFuture = isCurrentMonth && item.day > today
      const day = isCurrentMonth ? Math.min(item.day, today) : item.day

      const date = addDays(monthStart, day - 1)
      const timestamp = date.toISOString()

      transactions.push({
        id: `t-${offset}-${index}`,
        title: item.title,
        amount: item.base + ((offset * 7 + index * 3) % 5) * item.variance,
        type: item.type,
        categoryId: item.categoryId,
        accountId: item.accountId,
        date: format(date, 'yyyy-MM-dd'),
        description: '',
        status: isFuture && item.pendingWhenFuture ? TRANSACTION_STATUS.PENDING : TRANSACTION_STATUS.COMPLETED,
        createdAt: timestamp,
        updatedAt: timestamp,
      })
    })
  }

  return transactions
}

// Sample budgets for the current month (plus one yearly), so a fresh install shows every status.
function generateBudgets(now = new Date()) {
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  const monthly = [
    { id: 'bud-food', name: 'Groceries and dining', categoryId: 'cat-food', amount: 9000 },
    { id: 'bud-rent', name: 'Housing', categoryId: 'cat-rent', amount: 25000 },
    { id: 'bud-transport', name: 'Commute', categoryId: 'cat-transport', amount: 6000 },
    { id: 'bud-shopping', name: 'Shopping', categoryId: 'cat-shopping', amount: 4000, alertThreshold: 80 },
    { id: 'bud-entertainment', name: 'Fun money', categoryId: 'cat-entertainment', amount: 5000 },
  ].map((b) => ({
    alertThreshold: DEFAULT_ALERT_THRESHOLD,
    ...b,
    period: BUDGET_PERIODS.MONTHLY,
    month,
    year,
    ...getBudgetRange(BUDGET_PERIODS.MONTHLY, month, year),
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  }))

  const yearly = {
    id: 'bud-utilities-year',
    name: 'Annual utilities',
    categoryId: 'cat-utilities',
    amount: 36000,
    alertThreshold: DEFAULT_ALERT_THRESHOLD,
    period: BUDGET_PERIODS.YEARLY,
    month: null,
    year,
    ...getBudgetRange(BUDGET_PERIODS.YEARLY, null, year),
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  }
  return [...monthly, yearly]
}

const inDays = (days) => format(addDays(new Date(), days), 'yyyy-MM-dd')

// All sample recurring items start in the future, so seeding never generates transactions by itself.
function generateRecurring() {
  const base = { description: '', endDate: null, lastGeneratedDate: null, status: 'ACTIVE', createdAt: SEED_TIMESTAMP, updatedAt: SEED_TIMESTAMP }
  return [
    { id: 'rec-netflix', title: 'Streaming subscription', amount: 649, type: TRANSACTION_TYPES.EXPENSE, categoryId: 'cat-entertainment', accountId: 'acc-card', frequency: 'MONTHLY', startDate: inDays(6) },
    { id: 'rec-rental', title: 'Rental income', amount: 15000, type: TRANSACTION_TYPES.INCOME, categoryId: 'cat-freelance', accountId: 'acc-checking', frequency: 'MONTHLY', startDate: inDays(12) },
    { id: 'rec-gym', title: 'Gym membership', amount: 4500, type: TRANSACTION_TYPES.EXPENSE, categoryId: 'cat-others', accountId: 'acc-checking', frequency: 'QUARTERLY', startDate: inDays(20) },
  ].map((r) => ({ ...base, ...r, nextDueDate: r.startDate }))
}

function generateBills() {
  const base = { notes: '', status: 'PENDING', paidDate: null, createdAt: SEED_TIMESTAMP, updatedAt: SEED_TIMESTAMP }
  return [
    { id: 'bill-card', name: 'Credit card payment', amount: 8200, categoryId: 'cat-others', accountId: 'acc-checking', dueDate: inDays(-3), frequency: 'MONTHLY' },
    { id: 'bill-electricity', name: 'Electricity bill', amount: 2600, categoryId: 'cat-utilities', accountId: 'acc-checking', dueDate: inDays(3), frequency: 'MONTHLY' },
    { id: 'bill-internet', name: 'Internet', amount: 999, categoryId: 'cat-utilities', accountId: 'acc-card', dueDate: inDays(12), frequency: 'MONTHLY' },
    { id: 'bill-insurance', name: 'Insurance premium', amount: 18000, categoryId: 'cat-others', accountId: 'acc-checking', dueDate: inDays(40), frequency: 'YEARLY', notes: 'Annual health cover' },
  ].map((b) => ({ ...base, ...b, startDate: b.dueDate }))
}

// Sample goals. Contributions to the linked savings account reduce that account's balance.
function generateGoals() {
  const timestamp = SEED_TIMESTAMP
  const base = { description: '', status: 'ACTIVE', completedDate: null, createdAt: timestamp, updatedAt: timestamp }
  return [
    { id: 'goal-emergency', name: 'Emergency Fund', description: '6 months of expenses', targetAmount: 300000, targetDate: inDays(300), category: 'EMERGENCY_FUND', priority: 'HIGH', accountId: 'acc-savings' },
    { id: 'goal-laptop', name: 'Buy a Laptop', targetAmount: 90000, targetDate: inDays(120), category: 'ELECTRONICS', priority: 'MEDIUM', accountId: null },
    { id: 'goal-vacation', name: 'Vacation', targetAmount: 120000, targetDate: inDays(240), category: 'VACATION', priority: 'LOW', accountId: null, status: 'PAUSED' },
  ].map((g) => ({ ...base, ...g }))
}

function generateContributions() {
  const entry = (id, goalId, amount, daysAgo, accountId, notes = '') => ({
    id, goalId, type: 'CONTRIBUTION', amount, date: inDays(-daysAgo), accountId, notes, requestId: id,
    createdAt: SEED_TIMESTAMP, updatedAt: SEED_TIMESTAMP,
  })
  return [
    entry('gc-1', 'goal-emergency', 20000, 60, 'acc-savings', 'Monthly top-up'),
    entry('gc-2', 'goal-emergency', 20000, 30, 'acc-savings', 'Monthly top-up'),
    entry('gc-3', 'goal-emergency', 20000, 2, 'acc-savings', 'Monthly top-up'),
    entry('gc-4', 'goal-laptop', 8000, 50, null),
    entry('gc-5', 'goal-laptop', 8000, 15, null),
    entry('gc-6', 'goal-vacation', 15000, 80, null, 'Before pausing'),
  ]
}

export const seedData = {
  categories: [
    { id: 'cat-salary', name: 'Salary', type: TRANSACTION_TYPES.INCOME, color: '#16a34a' },
    { id: 'cat-freelance', name: 'Freelance', type: TRANSACTION_TYPES.INCOME, color: '#0d9488' },
    { id: 'cat-food', name: 'Food', type: TRANSACTION_TYPES.EXPENSE, color: '#f97316' },
    { id: 'cat-rent', name: 'Rent', type: TRANSACTION_TYPES.EXPENSE, color: '#6366f1' },
    { id: 'cat-transport', name: 'Transport', type: TRANSACTION_TYPES.EXPENSE, color: '#0ea5e9' },
    { id: 'cat-shopping', name: 'Shopping', type: TRANSACTION_TYPES.EXPENSE, color: '#ec4899' },
    { id: 'cat-entertainment', name: 'Entertainment', type: TRANSACTION_TYPES.EXPENSE, color: '#a855f7' },
    { id: 'cat-utilities', name: 'Utilities', type: TRANSACTION_TYPES.EXPENSE, color: '#eab308' },
    { id: 'cat-others', name: 'Others', type: TRANSACTION_TYPES.EXPENSE, color: '#94a3b8' },
  ],
  accounts: [
    { id: 'acc-checking', name: 'Checking', type: ACCOUNT_TYPES.BANK, openingBalance: 25000, currency: DEFAULT_CURRENCY, description: 'Primary salary account', isActive: true, createdAt: SEED_TIMESTAMP, updatedAt: SEED_TIMESTAMP },
    { id: 'acc-savings', name: 'Savings', type: ACCOUNT_TYPES.BANK, openingBalance: 150000, currency: DEFAULT_CURRENCY, description: 'Emergency fund', isActive: true, createdAt: SEED_TIMESTAMP, updatedAt: SEED_TIMESTAMP },
    { id: 'acc-card', name: 'Daily Wallet', type: ACCOUNT_TYPES.WALLET, openingBalance: 250000, currency: DEFAULT_CURRENCY, description: 'UPI wallet for everyday spending', isActive: true, createdAt: SEED_TIMESTAMP, updatedAt: SEED_TIMESTAMP },
    { id: 'acc-cash', name: 'Cash in Hand', type: ACCOUNT_TYPES.CASH, openingBalance: 5000, currency: DEFAULT_CURRENCY, description: '', isActive: true, createdAt: SEED_TIMESTAMP, updatedAt: SEED_TIMESTAMP },
  ],
  transactions: generateTransactions(),
  transfers: [],
  budgets: generateBudgets(),
  recurring: generateRecurring(),
  bills: generateBills(),
  contributions: generateContributions(),
  goals: generateGoals(),
}
