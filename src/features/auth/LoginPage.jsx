import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import FormField from '../../components/ui/FormField'
import { inputClass } from '../../components/ui/inputClass'
import { useAuth } from '../../auth/AuthContext'
import { consumeNotice } from '../../auth/authStore'
import { getEmptyLoginValues, toFieldErrors, toLoginPayload, validateLogin } from '../../auth/authModel'
import { getErrorMessage } from '../../services/apiClient'
import AuthLayout from './AuthLayout'

export default function LoginPage() {
  const { login } = useAuth()
  const [values, setValues] = useState(getEmptyLoginValues)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [notice] = useState(consumeNotice)
  const [submitting, setSubmitting] = useState(false)

  const bind = (name) => ({
    value: values[name],
    onChange: (event) => {
      setValues((prev) => ({ ...prev, [name]: event.target.value }))
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    },
  })

  // On success the session changes and the route guard moves the user on; nothing to navigate here.
  const handleSubmit = async (event) => {
    event.preventDefault()
    const validation = validateLogin(values)
    setErrors(validation)
    setFormError(null)
    if (Object.keys(validation).length > 0) return
    setSubmitting(true)
    try {
      await login(toLoginPayload(values))
    } catch (error) {
      setErrors(toFieldErrors(error, ['email', 'password']))
      setFormError(getErrorMessage(error))
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Sign in"
      description="Welcome back. Sign in to see your finances."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-medium text-emerald-600 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {notice && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">{notice}</p>}
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
        <FormField label="Email address" error={errors.email}>
          <input type="email" autoComplete="email" autoFocus {...bind('email')} className={inputClass(errors.email)} />
        </FormField>
        <FormField label="Password" error={errors.password}>
          <input type="password" autoComplete="current-password" {...bind('password')} className={inputClass(errors.password)} />
        </FormField>
        <button type="submit" disabled={submitting} className="btn-primary w-full justify-center">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  )
}
