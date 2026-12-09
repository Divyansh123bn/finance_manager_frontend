import { Wallet } from 'lucide-react'

// Centered card used by the sign-in and registration pages.
export default function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2 text-xl font-semibold text-navy-900">
          <Wallet className="h-7 w-7 text-emerald-500" />
          Finance Manager
        </div>
        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-semibold text-navy-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-navy-500">{description}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <p className="mt-4 text-center text-sm text-navy-500">{footer}</p>}
      </div>
    </div>
  )
}
