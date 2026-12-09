import { TRANSACTION_TYPES } from './transaction'

export const CATEGORY_NAME_MAX_LENGTH = 50
export const DEFAULT_CATEGORY_COLOR = '#94a3b8'

const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/

/** Category shape: { id, name, type (INCOME|EXPENSE), color (#rrggbb), createdAt, updatedAt } */

export const getEmptyCategoryValues = (type = TRANSACTION_TYPES.EXPENSE) => ({ name: '', type, color: DEFAULT_CATEGORY_COLOR })

export const toCategoryFormValues = (category) => ({ name: category.name, type: category.type, color: category.color || DEFAULT_CATEGORY_COLOR })

export const toCategoryPayload = (values) => ({ name: values.name.trim(), type: values.type, color: values.color })

// Same rules as the backend: unique name per type (case-insensitive), at most 50 characters, #rrggbb colour.
export function validateCategory(values, existingCategories, editingId = null) {
  const errors = {}
  const name = values.name.trim()

  if (!name) errors.name = 'Category name is required'
  else if (name.length > CATEGORY_NAME_MAX_LENGTH) errors.name = `Name must be ${CATEGORY_NAME_MAX_LENGTH} characters or fewer`
  else if (existingCategories.some((c) => c.id !== editingId && c.type === values.type && c.name.trim().toLowerCase() === name.toLowerCase())) {
    errors.name = 'A category with this name already exists'
  }

  if (!Object.hasOwn(TRANSACTION_TYPES, values.type)) errors.type = 'Select a type'
  if (!COLOR_PATTERN.test(values.color)) errors.color = 'Pick a valid colour'
  return errors
}
