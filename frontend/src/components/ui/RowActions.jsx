import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from './Button'

export default function RowActions({ onEdit, onDelete }) {
  const { t } = useTranslation()

  return (
    <div className="flex justify-end gap-1">
      {onEdit ? (
        <Button variant="ghost" size="icon" onClick={onEdit} aria-label={t('crud.edit')}>
          <Pencil size={16} />
        </Button>
      ) : null}
      {onDelete ? (
        <Button variant="ghost" size="icon" onClick={onDelete} aria-label={t('crud.delete')}>
          <Trash2 size={16} />
        </Button>
      ) : null}
    </div>
  )
}
