export const inputClass = (hasError) =>
  `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
    hasError ? 'border-red-400' : 'border-navy-200'
  }`
