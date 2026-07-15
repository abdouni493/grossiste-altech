import { useRef, useState, useEffect, useMemo } from 'react'
import { useReactToPrint } from 'react-to-print'
import { format } from 'date-fns'
import { Modal } from '@/components/ui/Modal'
import { VersementPrint } from './VersementPrint'
import { useTranslation } from '@/i18n/useTranslation'
import { formatMoney } from '@/utils/helpers'
import type { Sale, Payment, StoreSettings } from '@/types'

/**
 * Drop-in controller for printing a "Bon de versement". The parent sets `sale`
 * to request a print; if the sale has one payment it prints directly, otherwise
 * a payment picker is shown first. Calls `onClose` when done/cancelled.
 * Optionally pass `payment` to print a specific payment without the picker.
 */
export const VersementPrinter = ({
  sale,
  payment,
  settings,
  onClose,
}: {
  sale: Sale | null
  payment?: Payment | null
  settings: StoreSettings
  onClose: () => void
}) => {
  const { t } = useTranslation()
  const printRef = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState<Payment | null>(null)
  const handlePrint = useReactToPrint({ content: () => printRef.current, onAfterPrint: onClose })

  useEffect(() => {
    if (!sale) {
      setSelected(null)
      return
    }
    const target = payment ?? (sale.payments.length === 1 ? sale.payments[0] : null)
    if (sale.payments.length === 0) {
      onClose()
      return
    }
    if (target) {
      setSelected(target)
      setTimeout(() => handlePrint(), 80)
    } else {
      setSelected(null) // multiple payments → show picker
    }
  }, [sale, payment]) // eslint-disable-line react-hooks/exhaustive-deps

  const paidCumulative = useMemo(() => {
    if (!sale || !selected) return 0
    const idx = sale.payments.findIndex((p) => p.id === selected.id)
    return sale.payments.slice(0, (idx >= 0 ? idx : 0) + 1).reduce((s, p) => s + p.amount, 0)
  }, [sale, selected])

  if (!sale) return null
  const needPicker = sale.payments.length > 1 && !selected

  const pick = (p: Payment) => {
    setSelected(p)
    setTimeout(() => handlePrint(), 80)
  }

  return (
    <>
      <Modal open={needPicker} onClose={onClose} title={t('selectPayment')} size="sm">
        <div className="space-y-2">
          {sale.payments.map((p) => (
            <button
              key={p.id}
              onClick={() => pick(p)}
              className="flex w-full items-center justify-between rounded-xl border border-wood-light/30 px-3 py-2.5 text-sm transition hover:bg-wood-cream"
            >
              <span className="text-wood-medium">{format(new Date(p.date), 'dd/MM/yyyy')}</span>
              <span className="text-mono font-bold text-sage">{formatMoney(p.amount, settings.currency)}</span>
            </button>
          ))}
        </div>
      </Modal>
      <div className="hidden">
        {selected && (
          <VersementPrint ref={printRef} sale={sale} payment={selected} settings={settings} paidCumulative={paidCumulative} />
        )}
      </div>
    </>
  )
}
