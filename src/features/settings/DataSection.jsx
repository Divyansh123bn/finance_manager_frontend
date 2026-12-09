import { Database, Download, FileSpreadsheet, RotateCcw, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { accountService, categoryService, dataService, transactionService } from '../../services'
import { getErrorMessage } from '../../services/apiClient'
import { useSettings } from '../../settings/SettingsContext'
import { downloadCsv, downloadFile } from '../../utils/csv'
import { formatDate, todayISO } from '../../utils/finance'
import { transactionExportRows } from '../../utils/reports'
import SettingsSection from './SettingsSection'

const FLASH_KEY = 'finance-manager:flash'
const BACKUP_FORMAT = 'finance-manager-backup'
const BACKUP_VERSION = 1
const MAX_BACKUP_BYTES = 10 * 1024 * 1024
const COUNT_LABELS = { transactions: 'transactions', accounts: 'accounts', budgets: 'budgets', goals: 'goals', bills: 'bills', recurring: 'recurring items' }

// Quick local check so an obviously wrong file is refused before it is sent; the backend validates everything again.
function readBackupFile(text) {
  if (typeof text !== 'string' || text.length > MAX_BACKUP_BYTES) return { errors: ['The file is empty or larger than 10 MB.'] }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    return { errors: ['The file is not valid JSON.'] }
  }
  if (parsed?.format !== BACKUP_FORMAT) return { errors: ['This is not a Finance Manager backup file.'] }
  if (parsed.version !== BACKUP_VERSION) {
    return { errors: [`Backup version ${String(parsed.version)} is not supported (this app reads version ${BACKUP_VERSION}).`] }
  }
  if (!parsed.data || typeof parsed.data !== 'object') return { errors: ['The backup has no data section.'] }
  const counts = Object.fromEntries(Object.keys(COUNT_LABELS).map((key) => [key, Array.isArray(parsed.data[key]) ? parsed.data[key].length : 0]))
  return { backup: parsed, counts }
}

const buttonClass = 'inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-surface px-3 py-2 text-sm font-medium text-navy-800 hover:bg-navy-50 disabled:opacity-50'

// The message is read once per page load and kept: loading the imported settings can change the display formats,
// which remounts the page, and a remounted section must still show it.
let loadedFlash
function takeFlash() {
  if (loadedFlash === undefined) {
    loadedFlash = sessionStorage.getItem(FLASH_KEY)
    sessionStorage.removeItem(FLASH_KEY)
  }
  return loadedFlash
}

// Importing or clearing replaces what every page has loaded, so the page reloads afterwards with this notice.
const reloadWithNotice = (message) => {
  sessionStorage.setItem(FLASH_KEY, message)
  window.location.reload()
}

export default function DataSection() {
  const { resetSettings, showNotice } = useSettings()
  const fileInput = useRef(null)
  const [flash] = useState(takeFlash)
  const [message, setMessage] = useState(null) // { tone: 'success' | 'error' | 'info', text }
  const [importErrors, setImportErrors] = useState([])
  const [dialog, setDialog] = useState(null) // { kind: 'import' | 'clear' | 'reset', backup?, fileName? }


  const exportJson = async () => {
    setMessage(null)
    try {
      const backup = await dataService.export()
      downloadFile(`finance-manager-backup-${todayISO()}.json`, JSON.stringify(backup, null, 2), 'application/json')
      setMessage({ tone: 'success', text: 'Backup downloaded. It includes all your data and settings.' })
    } catch (err) {
      setMessage({ tone: 'error', text: getErrorMessage(err) })
    }
  }

  const exportTransactionsCsv = async () => {
    setMessage(null)
    try {
      const [transactions, categories, accounts] = await Promise.all([transactionService.list(), categoryService.list(), accountService.list()])
      if (transactions.length === 0) {
        setMessage({ tone: 'info', text: 'There are no transactions to export.' })
        return
      }
      const rows = transactionExportRows(transactions, new Map(categories.map((c) => [c.id, c])), new Map(accounts.map((a) => [a.id, a])))
      downloadCsv(`transactions_all_${todayISO()}.csv`, rows)
      setMessage({ tone: 'success', text: `${transactions.length} transactions exported.` })
    } catch (err) {
      setMessage({ tone: 'error', text: getErrorMessage(err) })
    }
  }

  // Validation happens first and never writes anything; replacing data needs a second, explicit confirmation.
  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setMessage(null)
    const result = readBackupFile(await file.text())
    if (!result.backup) {
      setImportErrors(result.errors)
      return
    }
    setImportErrors([])
    setDialog({ kind: 'import', backup: result.backup, counts: result.counts, fileName: file.name })
  }

  const importSummary = ({ backup, counts: found }) => {
    const counts = Object.entries(COUNT_LABELS).map(([key, label]) => `${found[key]} ${label}`).join(', ')
    const when = typeof backup.exportedAt === 'string' ? ` exported on ${formatDate(backup.exportedAt.slice(0, 10))}` : ''
    return `Replace ALL current data with "${dialog.fileName}"${when}? It contains ${counts}. Your current data will be overwritten and this cannot be undone, so download a backup first if you may need it.`
  }

  const notice = flash ?? null

  return (
    <SettingsSection id="data" icon={Database} title="Data management" description="Back up, restore or clear everything saved in your account.">
      {notice && <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>}
      {message && (
        <p
          role={message.tone === 'error' ? 'alert' : 'status'}
          className={`mb-4 rounded-lg px-3 py-2 text-sm ${message.tone === 'error' ? 'bg-red-50 text-red-700' : message.tone === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-navy-50 text-navy-700'}`}
        >
          {message.text}
        </p>
      )}
      {importErrors.length > 0 && (
        <div role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          <p className="font-medium">This file cannot be imported. Your data was not changed.</p>
          <ul className="mt-1 list-inside list-disc text-xs">
            {importErrors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={exportJson} className={buttonClass}><Download className="h-4 w-4" /> Export all data (JSON)</button>
        <button type="button" onClick={exportTransactionsCsv} className={buttonClass}><FileSpreadsheet className="h-4 w-4" /> Download transactions (CSV)</button>
        <button type="button" onClick={() => fileInput.current?.click()} className={buttonClass}><Upload className="h-4 w-4" /> Import from JSON</button>
        <input ref={fileInput} type="file" accept="application/json,.json" onChange={handleFile} className="hidden" aria-label="Choose a backup file to import" />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-navy-100 pt-4">
        <p className="text-xs text-navy-500">Importing replaces your data only after you confirm. Files are checked first, and nothing changes if they are invalid.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setDialog({ kind: 'reset' })} className={buttonClass}><RotateCcw className="h-4 w-4" /> Reset settings</button>
          <button type="button" onClick={() => setDialog({ kind: 'clear' })} className={`${buttonClass} text-red-600 hover:bg-red-50`}><Trash2 className="h-4 w-4" /> Clear all data</button>
        </div>
      </div>

      {dialog?.kind === 'import' && (
        <ConfirmDialog
          title="Replace all data"
          message={importSummary(dialog)}
          confirmLabel="Replace data"
          busyLabel="Importing..."
          onConfirm={async () => {
            await dataService.import(dialog.backup)
            reloadWithNotice('Backup imported. Your data and settings were replaced.')
          }}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'clear' && (
        <ConfirmDialog
          title="Clear all data"
          message="Delete all transactions, accounts, budgets, bills, recurring items and goals? Default categories and your settings are kept. This cannot be undone, so export a backup first if you may need it."
          confirmLabel="Clear all data"
          busyLabel="Clearing..."
          onConfirm={async () => {
            await dataService.clear()
            reloadWithNotice('All data was cleared.')
          }}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'reset' && (
        <ConfirmDialog
          title="Reset settings"
          message="Restore every setting to its default? Your profile goes back to your account name and email. Financial data is not affected."
          confirmLabel="Reset settings"
          busyLabel="Resetting..."
          tone="primary"
          onConfirm={async () => {
            resetSettings()
            showNotice('data', 'Settings reset to defaults')
            setDialog(null)
          }}
          onCancel={() => setDialog(null)}
        />
      )}
    </SettingsSection>
  )
}
