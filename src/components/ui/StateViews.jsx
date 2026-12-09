import { AlertCircle, Inbox, Loader2 } from 'lucide-react'

export function LoadingState({ label = 'Loading...' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 p-10 text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin" />
      <span>{label}</span>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 p-10 text-center text-red-600">
      <AlertCircle className="h-6 w-6" />
      <p>{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-red-200 px-3 py-1.5 text-sm hover:bg-red-50"
        >
          Try again
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center gap-2 p-10 text-center text-slate-500">
      <Inbox className="h-6 w-6" />
      <p className="font-medium text-slate-700">{title}</p>
      {description && <p className="text-sm">{description}</p>}
      {action}
    </div>
  )
}
