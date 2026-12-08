import { Database, Download, FileSpreadsheet, RotateCcw, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { applyBackup, buildBackup, clearAllData, parseBackup } from '../../mock/dataManager'
import { accountService, categoryService, transactionService } from '../../services'
import { getErrorMessage } from '../../services/apiClient'
import { useSettings } from '../../settings/SettingsContext'
import { downloadCsv, downloadFile } from '../../utils/csv'
import { formatDate, todayISO } from '../../utils/finance'
import { transactionExportRows } from '../../utils/reports'
import SettingsSection from './SettingsSection'

const FLASH_KEY = 'finance-manager:flash'
const COUNT_LABELS = { transactions: 'transactions', accounts: 'accounts', budgets: 'budgets', goals: 'goals', bills: 'bills', recurring: 'recurring items' }

const buttonClass = 'inline-flex items-center gap-2 rounded-lg border border-navy-200 bg-surface px-3 py-2 text-sm font-medium text-navy-800 hover:bg-navy-50 disabled:opacity-50'

// Importing or clearing replaces what every page has loaded, so the page reloads afterwards with this notice.
const reloadWithNotice = (message) => {
  sessionStorage.setItem(FLASH_KEY, message)
  window.location.reload()
}

export default function DataSection() {
  const { resetSettings, showNotice } = useSettings()
  const fileInput = useRef(null)
  const [flash] = useState(() => sessionStorage.getItem(FLASH_KEY))
  const [message, setMessage] = useState(null) // { tone: 'success' | 'error' | 'info', text }
  const [importErrors, setImportErrors] = useState([])
  const [dialog, setDialog] = useState(null) // { kind: 'import' | 'clear' | 'reset', backup?, fileName? }

  useEffect(() => sessionStorage.removeItem(FLASH_KEY), [])

  const exportJson = () => {
    downloadFile(`finance-manager-backup-${todayISO()}.json`, JSON.stringify(buildBackup(), null, 2), 'application/json')
    setMessage({ tone: 'success', text: 'Backup downloaded. It includes all your data and settings.' })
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
    const result = parseBackup(await file.text())
    if (!result.ok) {
      setImportErrors(result.errors)
      return
    }
    setImportErrors([])
    setDialog({ kind: 'import', backup: result.backup, fileName: file.name })
  }

  const importSummary = (backup) => {
    const counts = Object.entries(COUNT_LABELS).map(([key, label]) => `${backup.counts[key]} ${label}`).join(', ')
    const when = backup.exportedAt ? ` exported on ${formatDate(backup.exportedAt.slice(0, 10))}` : ''
    return `Replace ALL current data with "${dialog.fileName}"${when}? It contains ${counts}. Your current data will be overwritten and this cannot be undone, so download a backup first if you may need it.`
  }

  const notice = flash ?? null

  return (
    <SettingsSection id="data" icon={Database} title="Data management" description="Back up, restore or clear everything stored in this browser.">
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
          message={importSummary(dialog.backup)}
          confirmLabel="Replace data"
          busyLabel="Importing..."
          onConfirm={async () => {
            applyBackup(dialog.backup)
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
            clearAllData()
            reloadWithNotice('All data was cleared.')
          }}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'reset' && (
        <ConfirmDialog
          title="Reset settings"
          message="Restore every setting to its default? Your profile is cleared too. Financial data is not affected."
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
