import { BILL_PAYMENT_STATE } from '../models/bill'
import { TRANSACTION_STATUS, TRANSACTION_TYPES } from '../models/transaction'
import { billPaymentKey, firstOccurrenceAfter } from '../utils/recurrence'
import { todayISO } from '../utils/finance'
import { isDuplicateError } from './recurringProcessor'
import { accountService, billService, transactionService } from './index'

/**
 * Pays one cycle of a bill: creates the expense transaction (the account balance follows from it),
 * then marks the bill paid (one-time) or moves it to the next due date (recurring).
 *
 * The transaction key "bill:<id>:<dueDate>" makes the payment exactly-once: a repeated or stale call
 * hits the 409 duplicate check, creates nothing, and just finishes updating the bill.
 */
export async function payBill(bill, { today = todayISO() } = {}) {
  if (bill.status === BILL_PAYMENT_STATE.PAID) throw new Error('This bill is already paid')

  const account = await accountService.get(bill.accountId).catch(() => null)
  if (!account?.isActive) throw new Error('The bill\'s account is missing or archived. Edit the bill to choose another account.')

  try {
    await transactionService.create({
      title: bill.name,
      amount: bill.amount,
      type: TRANSACTION_TYPES.EXPENSE,
      categoryId: bill.categoryId,
      accountId: bill.accountId,
      date: today,
      description: bill.notes ? `Bill payment: ${bill.notes}` : 'Bill payment',
      status: TRANSACTION_STATUS.COMPLETED,
      sourceKey: billPaymentKey(bill.id, bill.dueDate),
    })
  } catch (error) {
    if (!isDuplicateError(error)) throw error
  }

  if (bill.frequency === 'ONE_TIME') {
    await billService.update(bill.id, { status: BILL_PAYMENT_STATE.PAID, paidDate: today })
  } else {
    await billService.update(bill.id, { dueDate: firstOccurrenceAfter(bill.startDate, bill.frequency, bill.dueDate) })
  }
}
