import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import { BILL_PAYMENT_STATE } from '../models/bill'
import { isBillPayment } from './recurrence'

export const BILL_STATUS = { UPCOMING: 'UPCOMING', DUE_SOON: 'DUE_SOON', OVERDUE: 'OVERDUE', PAID: 'PAID' }
export const BILL_STATUS_LABELS = { UPCOMING: 'Upcoming', DUE_SOON: 'Due soon', OVERDUE: 'Overdue', PAID: 'Paid' }
export const BILL_STATUS_TONE = { UPCOMING: 'neutral', DUE_SOON: 'warning', OVERDUE: 'danger', PAID: 'success' }
export const DUE_SOON_DAYS = 7

const round = (value) => Math.round(value * 100) / 100
const sum = (bills) => round(bills.reduce((total, b) => total + b.amount, 0))
const byDueDate = (a, b) => a.dueDate.localeCompare(b.dueDate)

export function getBillStatus(bill, today) {
  if (bill.status === BILL_PAYMENT_STATE.PAID) return BILL_STATUS.PAID
  const daysUntilDue = differenceInCalendarDays(parseISO(bill.dueDate), parseISO(today))
  if (daysUntilDue < 0) return BILL_STATUS.OVERDUE
  return daysUntilDue <= DUE_SOON_DAYS ? BILL_STATUS.DUE_SOON : BILL_STATUS.UPCOMING
}

export const withStatus = (bills, today) => bills.map((b) => ({ ...b, displayStatus: getBillStatus(b, today) }))

export function filterBills(billsWithStatus, { status = 'ALL', month = 'ALL' }) {
  return billsWithStatus
    .filter((b) => status === 'ALL' || b.displayStatus === status)
    .filter((b) => month === 'ALL' || b.dueDate.startsWith(month))
    .sort(byDueDate)
}

export const getBillMonthOptions = (bills) => [...new Set(bills.map((b) => b.dueDate.slice(0, 7)))].sort().reverse()

// Payments are the expense transactions created when a bill is marked paid.
export const getBillPayments = (transactions) => transactions.filter(isBillPayment)

export function buildBillsOverview(bills, transactions, today) {
  const all = withStatus(bills, today)
  const unpaid = all.filter((b) => b.displayStatus !== BILL_STATUS.PAID)
  const upcoming = unpaid.filter((b) => b.displayStatus !== BILL_STATUS.OVERDUE).sort(byDueDate)
  const overdue = unpaid.filter((b) => b.displayStatus === BILL_STATUS.OVERDUE).sort(byDueDate)
  const month = today.slice(0, 7)
  const dueThisMonth = unpaid.filter((b) => b.dueDate.startsWith(month))
  const weekEnd = format(addDays(parseISO(today), DUE_SOON_DAYS), 'yyyy-MM-dd')
  const payments = getBillPayments(transactions).sort((a, b) => b.date.localeCompare(a.date))

  return {
    all,
    upcoming,
    overdue,
    nextSevenDays: unpaid.filter((b) => b.dueDate >= today && b.dueDate <= weekEnd).sort(byDueDate),
    recentPaid: payments.slice(0, 5),
    summary: {
      upcomingTotal: sum(upcoming),
      upcomingCount: upcoming.length,
      overdueTotal: sum(overdue),
      overdueCount: overdue.length,
      dueThisMonthTotal: sum(dueThisMonth),
      dueThisMonthCount: dueThisMonth.length,
      paidThisMonth: sum(payments.filter((p) => p.date.startsWith(month))),
    },
  }
}
