import { useTranslation } from 'react-i18next'
import Button from './Button'

export default function Pagination({ page, pageCount, onPageChange }) {
  const { t } = useTranslation()
  if (pageCount <= 1) return null

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">{t('catalog.pageOf', { page, pageCount })}</p>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          {t('catalog.prev')}
        </Button>
        <Button variant="secondary" size="sm" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
          {t('catalog.next')}
        </Button>
      </div>
    </div>
  )
}
