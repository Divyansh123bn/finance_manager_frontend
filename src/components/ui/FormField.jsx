export default function FormField({ label, error, hint, children }) {
  return (
    <label className="block text-sm font-medium text-navy-700">
      {label}
      <div className="mt-1">{children}</div>
      {hint && !error && <p className="mt-1 text-xs font-normal text-navy-500">{hint}</p>}
      {error && <p role="alert" className="mt-1 text-xs font-normal text-red-600">{error}</p>}
    </label>
  )
}
