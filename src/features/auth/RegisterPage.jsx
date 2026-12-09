import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import FormField from '../../components/ui/FormField'
import { inputClass } from '../../components/ui/inputClass'
import { useAuth } from '../../auth/AuthContext'
import {
  getEmptyRegisterValues,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  toFieldErrors,
  toRegisterPayload,
  validateRegister,
} from '../../auth/authModel'
import { getErrorMessage } from '../../services/apiClient'
import AuthLayout from './AuthLayout'

export default function RegisterPage() {
  const { register } = useAuth()
  const [values, setValues] = useState(getEmptyRegisterValues)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const bind = (name) => ({
    value: values[name],
    onChange: (event) => {
      setValues((prev) => ({ ...prev, [name]: event.target.value }))
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    },
  })

  // Registering also signs the user in (the backend returns a token), so the route guard moves them on.
  const handleSubmit = async (event) => {
    event.preventDefault()
    const validation = validateRegister(values)
    setErrors(validation)
    setFormError(null)
    if (Object.keys(validation).length > 0) return
    setSubmitting(true)
    try {
      await register(toRegisterPayload(values))
    } catch (error) {
      const fieldErrors = toFieldErrors(error, ['name', 'email', 'password'])
      setErrors(fieldErrors)
      setFormError(Object.keys(fieldErrors).length > 0 ? null : getErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Your accounts, budgets and goals are private to you."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-emerald-600 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <FormField label="Full name" error={errors.name}>
          <input type="text" autoComplete="name" autoFocus {...bind('name')} className={inputClass(errors.name)} />
        </FormField>
        <FormField label="Email address" error={errors.email}>
          <input type="email" autoComplete="email" {...bind('email')} className={inputClass(errors.email)} />
        </FormField>
        <FormField label="Password" error={errors.password} hint={`${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters.`}>
          <input type="password" autoComplete="new-password" {...bind('password')} className={inputClass(errors.password)} />
        </FormField>
        <FormField label="Confirm password" error={errors.confirmPassword}>
          <input type="password" autoComplete="new-password" {...bind('confirmPassword')} className={inputClass(errors.confirmPassword)} />
        </FormField>
        <button type="submit" disabled={submitting} className="btn-primary w-full justify-center">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  )
}
