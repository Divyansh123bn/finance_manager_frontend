import { addDays, format, startOfMonth, subMonths } from 'date-fns'
import { TRANSACTION_STATUS, TRANSACTION_TYPES } from '../models/transaction'

const MONTHS_OF_HISTORY = 12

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
    { id: 'acc-checking', name: 'Checking', type: 'bank', openingBalance: 25000 },
    { id: 'acc-savings', name: 'Savings', type: 'bank', openingBalance: 150000 },
    { id: 'acc-card', name: 'Credit Card', type: 'credit', openingBalance: 0 },
  ],
  transactions: generateTransactions(),
  budgets: [],
  goals: [],
}
