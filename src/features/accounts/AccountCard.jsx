import { Archive, ArchiveRestore, Eye, Pencil, Trash2 } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import { ACCOUNT_TYPE_LABELS } from '../../models/account'
import { formatCurrency } from '../../utils/finance'
import { ACCOUNT_TYPE_ICONS } from './accountIcons'

function IconButton({ label, onClick, disabled, danger, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`rounded p-1.5 text-navy-400 disabled:cursor-not-allowed disabled:opacity-40 ${
        danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-navy-100 hover:text-navy-700'
      }`}
    >
      {children}
    </button>
  )
}

export default function AccountCard({ account, balance, usage, onView, onEdit, onToggleArchive, onDelete }) {
  const Icon = ACCOUNT_TYPE_ICONS[account.type]
  const deleteLabel = usage.inUse
    ? 'Cannot delete: account has transactions or transfers. Archive it instead.'
    : `Delete ${account.name}`

  return (
    <article className={`card flex flex-col p-5 ${account.isActive ? '' : 'opacity-75'}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-navy-900">{account.name}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge>{ACCOUNT_TYPE_LABELS[account.type]}</Badge>
            {!account.isActive && <Badge tone="warning">Archived</Badge>}
          </div>
        </div>
      </div>

      <p className={`mt-4 truncate text-2xl font-semibold ${balance < 0 ? 'text-red-600' : 'text-navy-900'}`}>
        {formatCurrency(balance, account.currency)}
      </p>
      <p className="mt-1 line-clamp-1 min-h-5 text-sm text-navy-500">{account.description}</p>

      <div className="mt-4 flex items-center gap-1 border-t border-navy-100 pt-3">
        <IconButton label={`View ${account.name}`} onClick={() => onView(account)}>
          <Eye className="h-4 w-4" />
        </IconButton>
        <IconButton label={`Edit ${account.name}`} onClick={() => onEdit(account)}>
          <Pencil className="h-4 w-4" />
        </IconButton>
        <IconButton
          label={account.isActive ? `Archive ${account.name}` : `Restore ${account.name}`}
          onClick={() => onToggleArchive(account)}
        >
          {account.isActive ? <Archive className="h-4 w-4" /> : <ArchiveRestore className="h-4 w-4" />}
        </IconButton>
        <span className="ml-auto">
          <IconButton label={deleteLabel} onClick={() => onDelete(account)} disabled={usage.inUse} danger>
            <Trash2 className="h-4 w-4" />
          </IconButton>
        </span>
      </div>
    </article>
  )
}
