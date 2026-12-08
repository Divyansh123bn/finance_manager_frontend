import { createResourceService } from './createResourceService'

export const recurringService = createResourceService('/recurring')
export const billService = createResourceService('/bills')
export const transferService = createResourceService('/transfers')
export const transactionService = createResourceService('/transactions')
export const categoryService = createResourceService('/categories')
export const accountService = createResourceService('/accounts')
export const budgetService = createResourceService('/budgets')
export const goalService = createResourceService('/goals')
export const contributionService = createResourceService('/contributions')
