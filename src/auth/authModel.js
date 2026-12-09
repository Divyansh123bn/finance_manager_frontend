// Same limits as the backend (RegisterRequest / LoginRequest).
export const NAME_MAX_LENGTH = 100
export const EMAIL_MAX_LENGTH = 254
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 72

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const getEmptyLoginValues = () => ({ email: '', password: '' })
export const getEmptyRegisterValues = () => ({ name: '', email: '', password: '', confirmPassword: '' })

function validateEmail(value) {
  const email = value.trim()
  if (!email) return 'Email is required'
  if (!EMAIL_PATTERN.test(email) || email.length > EMAIL_MAX_LENGTH) return 'Enter a valid email address'
  return undefined
}

export function validateLogin(values) {
  const errors = {}
  const email = validateEmail(values.email)
  if (email) errors.email = email
  if (!values.password) errors.password = 'Password is required'
  return errors
}

export function validateRegister(values) {
  const errors = {}
  const name = values.name.trim()
  if (!name) errors.name = 'Name is required'
  else if (name.length > NAME_MAX_LENGTH) errors.name = `Name must be ${NAME_MAX_LENGTH} characters or fewer`

  const email = validateEmail(values.email)
  if (email) errors.email = email

  if (!values.password) errors.password = 'Password is required'
  else if (values.password.length < PASSWORD_MIN_LENGTH || values.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `Password must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters`
  }

  if (!errors.password && values.confirmPassword !== values.password) errors.confirmPassword = 'Passwords do not match'
  return errors
}

export const toLoginPayload = (values) => ({ email: values.email.trim(), password: values.password })
export const toRegisterPayload = (values) => ({
  name: values.name.trim(),
  email: values.email.trim(),
  password: values.password,
})

// The backend answers validation failures with { message: 'Validation failed', data: { field: message } }
// and a taken email with 409. Returns field errors to show next to the inputs (empty when there are none).
export function toFieldErrors(error, fields) {
  const status = error?.response?.status
  const data = error?.response?.data?.data
  const errors = {}
  if (status === 400 && data && typeof data === 'object') {
    for (const field of fields) if (typeof data[field] === 'string') errors[field] = data[field]
  }
  if (status === 409 && fields.includes('email')) errors.email = 'This email is already registered'
  return errors
}
