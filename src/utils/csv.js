const NEEDS_QUOTING = /[",\r\n]/
// Cells starting with these characters can be executed as formulas by spreadsheet apps.
const FORMULA_START = /^[=+\-@\t\r]/

export function toCsvCell(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : ''
  let text = String(value)
  if (FORMULA_START.test(text)) text = `'${text}`
  return NEEDS_QUOTING.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

// Leading BOM makes Excel read the file as UTF-8.
export const toCsv = (rows) => `﻿${rows.map((row) => row.map(toCsvCell).join(',')).join('\r\n')}`

export function downloadCsv(filename, rows) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
