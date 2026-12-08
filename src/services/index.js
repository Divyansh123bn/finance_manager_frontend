import { createResourceService } from './createResourceService'

export const transactionService = createResourceService('/transactions')
export const categoryService = createResourceService('/categories')
export const accountService = createResourceService('/accounts')
export const budgetService = createResourceService('/budgets')
export const goalService = createResourceService('/goals')
