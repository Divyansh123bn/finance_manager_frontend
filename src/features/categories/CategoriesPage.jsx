import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Modal from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews'
import { TRANSACTION_TYPES } from '../../models/transaction'
import CategoryForm from './CategoryForm'
import { useCategories } from './useCategories'

const iconButton = 'rounded p-1.5 text-navy-400'
const GROUPS = [
  { type: TRANSACTION_TYPES.INCOME, title: 'Income categories', empty: 'No income categories yet' },
  { type: TRANSACTION_TYPES.EXPENSE, title: 'Expense categories', empty: 'No expense categories yet' },
]

function CategoryGroup({ title, empty, items, usage, onAdd, onEdit, onDelete }) {
  return (
    <section className="card">
      <div className="flex items-center justify-between p-5 pb-3">
        <h2 className="font-semibold text-navy-900">{title}</h2>
        <button type="button" onClick={onAdd} className="rounded-lg border border-navy-200 px-3 py-1.5 text-sm hover:bg-navy-50">
          <Plus className="mr-1 inline h-4 w-4" />Add
        </button>
      </div>
      {items.length === 0 ? (
        <EmptyState title={empty} />
      ) : (
        <ul className="divide-y divide-navy-100">
          {items.map((category) => {
            const used = usage.get(category.id) ?? 0
            return (
              <li key={category.id} className="flex items-center gap-3 px-5 py-3">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: category.color }} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-navy-900">{category.name}</p>
                  <p className="text-xs text-navy-500">{used === 0 ? 'Not used yet' : `${used} ${used === 1 ? 'transaction' : 'transactions'}`}</p>
                </div>
                <button type="button" onClick={() => onEdit(category)} aria-label={`Edit ${category.name}`} className={`${iconButton} hover:bg-navy-100 hover:text-navy-700`}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => onDelete(category)} aria-label={`Delete ${category.name}`} className={`${iconButton} hover:bg-red-50 hover:text-red-600`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default function CategoriesPage() {
  const c = useCategories()
  // dialog: { kind: 'form' | 'delete', target?, type? }
  const [dialog, setDialog] = useState(null)
  const close = () => setDialog(null)
  const target = dialog?.target

  let content
  if (c.loading) content = <LoadingState label="Loading categories..." />
  else if (c.error) content = <ErrorState message={c.error} onRetry={c.reload} />
  else {
    content = (
      <div className="grid gap-6 lg:grid-cols-2">
        {GROUPS.map(({ type, title, empty }) => (
          <CategoryGroup
            key={type}
            title={title}
            empty={empty}
            items={c.categories.filter((category) => category.type === type)}
            usage={c.usage}
            onAdd={() => setDialog({ kind: 'form', type })}
            onEdit={(category) => setDialog({ kind: 'form', target: category })}
            onDelete={(category) => setDialog({ kind: 'delete', target: category })}
          />
        ))}
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Categories"
        description="Organize income and expenses"
        action={
          <button type="button" onClick={() => setDialog({ kind: 'form', type: TRANSACTION_TYPES.EXPENSE })} disabled={c.loading || Boolean(c.error)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add category
          </button>
        }
      />
      {content}

      {dialog?.kind === 'form' && (
        <Modal title={target ? 'Edit category' : 'Add category'} onClose={close}>
          <CategoryForm
            category={target ?? null}
            defaultType={dialog.type}
            categories={c.categories}
            typeLocked={target ? (c.usage.get(target.id) ?? 0) > 0 : false}
            onSubmit={async (payload) => {
              await c.save(payload, target?.id)
              close()
            }}
            onCancel={close}
          />
        </Modal>
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete category"
          message={`Delete "${target.name}"? Categories that are used by transactions, budgets, recurring items or bills cannot be deleted.`}
          onConfirm={async () => {
            await c.remove(target.id)
            close()
          }}
          onCancel={close}
        />
      )}
    </>
  )
}
