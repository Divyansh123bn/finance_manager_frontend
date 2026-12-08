import { useState } from 'react'
import { getErrorMessage } from '../../services/apiClient'
import Modal from './Modal'

const tones = {
  danger: 'bg-red-600 hover:bg-red-700',
  primary: 'bg-emerald-600 hover:bg-emerald-700',
}

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Delete',
  busyLabel = 'Deleting...',
  tone = 'danger',
  onConfirm,
  onCancel,
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const handleConfirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
    } catch (err) {
      setError(getErrorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal title={title} onClose={onCancel}>
      <p className="text-sm text-navy-600">{message}</p>
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={busy} className="rounded-lg border border-navy-200 px-4 py-2 text-sm hover:bg-navy-50 disabled:opacity-50">
          Cancel
        </button>
        <button type="button" onClick={handleConfirm} disabled={busy} className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${tones[tone]}`}>
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
