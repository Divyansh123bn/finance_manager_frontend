import { addDays, format, startOfMonth, subMonths } from 'date-fns'

const MONTHS_OF_HISTORY = 12

// base + variance steps give each month slightly different, but deterministic, amounts.
// pendingWhenFuture: in the current month, items dated after today are shown as pending.
const monthlyTemplate = [
  { day: 1, type: 'income', categoryId: 'cat-salary', accountId: 'acc-checking', description: 'Monthly salary', base: 85000, variance: 0 },
  { day: 15, type: 'income', categoryId: 'cat-freelance', accountId: 'acc-checking', description: 'Freelance project', base: 12000, variance: 3000, everyOtherMonth: true },
  { day: 2, type: 'expense', categoryId: 'cat-rent', accountId: 'acc-checking', description: 'Apartment rent', base: 22000, variance: 0 },
  { day: 5, type: 'expense', categoryId: 'cat-food', accountId: 'acc-card', description: 'Groceries', base: 3800, variance: 350 },
  { day: 21, type: 'expense', categoryId: 'cat-food', accountId: 'acc-card', description: 'Dinner out', base: 2200, variance: 400 },
  { day: 9, type: 'expense', categoryId: 'cat-utilities', accountId: 'acc-checking', description: 'Electricity bill', base: 2400, variance: 250, pendingWhenFuture: true },
  { day: 10, type: 'expense', categoryId: 'cat-transport', accountId: 'acc-card', description: 'Fuel and metro pass', base: 3000, variance: 300, pendingWhenFuture: true },
  { day: 14, type: 'expense', categoryId: 'cat-entertainment', accountId: 'acc-card', description: 'Movies and streaming', base: 1800, variance: 500 },
  { day: 18, type: 'expense', categoryId: 'cat-shopping', accountId: 'acc-card', description: 'Online shopping', base: 4500, variance: 1200 },
  { day: 25, type: 'expense', categoryId: 'cat-others', accountId: 'acc-checking', description: 'Miscellaneous', base: 1500, variance: 400 },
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

      transactions.push({
        id: `t-${offset}-${index}`,
        type: item.type,
        amount: item.base + ((offset * 7 + index * 3) % 5) * item.variance,
        categoryId: item.categoryId,
        accountId: item.accountId,
        date: format(addDays(monthStart, day - 1), 'yyyy-MM-dd'),
        description: item.description,
        status: isFuture && item.pendingWhenFuture ? 'pending' : 'completed',
      })
    })
  }

  return transactions
}

export const seedData = {
  categories: [
    { id: 'cat-salary', name: 'Salary', type: 'income', color: '#16a34a' },
    { id: 'cat-freelance', name: 'Freelance', type: 'income', color: '#0d9488' },
    { id: 'cat-food', name: 'Food', type: 'expense', color: '#f97316' },
    { id: 'cat-rent', name: 'Rent', type: 'expense', color: '#6366f1' },
    { id: 'cat-transport', name: 'Transport', type: 'expense', color: '#0ea5e9' },
    { id: 'cat-shopping', name: 'Shopping', type: 'expense', color: '#ec4899' },
    { id: 'cat-entertainment', name: 'Entertainment', type: 'expense', color: '#a855f7' },
    { id: 'cat-utilities', name: 'Utilities', type: 'expense', color: '#eab308' },
    { id: 'cat-others', name: 'Others', type: 'expense', color: '#94a3b8' },
  ],
  accounts: [
    { id: 'acc-checking', name: 'Checking', type: 'bank', balance: 184500 },
    { id: 'acc-savings', name: 'Savings', type: 'bank', balance: 520000 },
    { id: 'acc-card', name: 'Credit Card', type: 'credit', balance: -23400 },
  ],
  transactions: generateTransactions(),
  budgets: [],
  goals: [],
}
