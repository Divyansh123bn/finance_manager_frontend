export const ALL = 'ALL'

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'highest', label: 'Highest amount' },
  { value: 'lowest', label: 'Lowest amount' },
]

export const DEFAULT_FILTERS = {
  search: '',
  type: ALL,
  categoryId: ALL,
  accountId: ALL,
  dateFrom: '',
  dateTo: '',
  sort: 'newest',
}

export const hasActiveFilters = (filters, defaults = DEFAULT_FILTERS) =>
  Object.keys(DEFAULT_FILTERS).some((key) => filters[key] !== defaults[key])

const byDate = (a, b) => a.date.localeCompare(b.date) || (a.createdAt ?? '').localeCompare(b.createdAt ?? '')

const comparators = {
  newest: (a, b) => byDate(b, a),
  oldest: byDate,
  highest: (a, b) => b.amount - a.amount,
  lowest: (a, b) => a.amount - b.amount,
}

export function applyFilters(transactions, filters) {
  const term = filters.search.trim().toLowerCase()

  return transactions
    .filter((t) => !term || t.title.toLowerCase().includes(term))
    .filter((t) => filters.type === ALL || t.type === filters.type)
    .filter((t) => filters.categoryId === ALL || t.categoryId === filters.categoryId)
    .filter((t) => filters.accountId === ALL || t.accountId === filters.accountId)
    .filter((t) => !filters.dateFrom || t.date >= filters.dateFrom)
    .filter((t) => !filters.dateTo || t.date <= filters.dateTo)
    .sort(comparators[filters.sort] ?? comparators.newest)
}
