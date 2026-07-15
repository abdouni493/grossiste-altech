import { forwardRef } from 'react'
import type { Sale, Payment, StoreSettings } from '@/types'
import { formatMoney, TIER_KEYS } from '@/utils/helpers'
import { useTranslation } from '@/i18n/useTranslation'
import { format } from 'date-fns'

interface VersementPrintProps {
  sale: Sale
  payment: Payment
  settings: StoreSettings
  /** Total paid up to and including this payment. */
  paidCumulative: number
}

/** Printable payment receipt ("Bon de Versement"). A4-friendly, reads as a half page. */
export const VersementPrint = forwardRef<HTMLDivElement, VersementPrintProps>(
  ({ sale, payment, settings, paidCumulative }, ref) => {
    const { t } = useTranslation()
    const idx = sale.payments.findIndex((p) => p.id === payment.id)
    const receiptNo = `${sale.reference}-V${(idx >= 0 ? idx : 0) + 1}`
    const rest = Math.max(0, sale.total - paidCumulative)

    return (
      <div
        ref={ref}
        className="print-area mx-auto max-w-[800px] bg-white p-10 text-charcoal"
        style={{ fontFamily: 'Inter, sans-serif' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b-2 border-wood-warm pb-5">
          <div className="flex items-center gap-3">
            {settings.logo ? (
              <img src={settings.logo} alt="logo" className="h-16 w-16 rounded-lg object-cover" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-wood-warm text-2xl font-bold text-white">
                {settings.name.charAt(0)}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold text-wood-dark" style={{ fontFamily: 'Playfair Display, serif' }}>
                {settings.name}
              </h1>
              <p className="text-xs text-wood-medium">{settings.description}</p>
              <p className="text-xs text-wood-medium">{settings.address}</p>
              <p className="text-xs text-wood-medium">
                {settings.phone} · {settings.email}
              </p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold uppercase tracking-wide text-wood-warm">{t('versementReceipt')}</h2>
            <p className="mt-1 text-sm font-semibold">{receiptNo}</p>
            <p className="text-xs text-wood-medium">{format(new Date(payment.date), 'dd/MM/yyyy')}</p>
          </div>
        </div>

        {/* Client + sale reference */}
        <div className="mt-6 flex justify-between gap-4">
          <div className="rounded-lg bg-wood-cream/50 p-4">
            <p className="text-xs font-semibold uppercase text-wood-medium">{t('client')}</p>
            <p className="text-base font-bold text-wood-dark">{sale.clientName}</p>
            <p className="text-xs text-wood-medium">
              {t('tarif')}: {t(TIER_KEYS[sale.priceTier])}
            </p>
          </div>
          <div className="text-right text-xs text-wood-medium">
            <p>
              {t('reference')}: <span className="font-semibold">{sale.reference}</span>
            </p>
            <p>{format(new Date(sale.date), 'dd/MM/yyyy')}</p>
          </div>
        </div>

        {/* Amount box — visually dominant */}
        <div className="mt-6 rounded-xl border-2 border-wood-warm bg-wood-cream/30 p-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-wood-medium">{t('amountPaidNow')}</p>
          <p className="mt-1 text-4xl font-bold text-wood-dark" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
            {formatMoney(payment.amount, settings.currency)}
          </p>
          {payment.note && (
            <p className="mt-2 text-xs text-wood-medium">
              {t('reason')}: {payment.note}
            </p>
          )}
        </div>

        {/* Recap */}
        <table className="mt-6 w-full text-sm">
          <tbody>
            <tr className="border-b border-wood-cream">
              <td className="py-2 text-wood-medium">{t('totalInvoice')}</td>
              <td className="py-2 text-right font-semibold" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                {formatMoney(sale.total, settings.currency)}
              </td>
            </tr>
            <tr className="border-b border-wood-cream">
              <td className="py-2 text-sage">{t('totalPaidToDate')}</td>
              <td className="py-2 text-right font-semibold text-sage" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                {formatMoney(paidCumulative, settings.currency)}
              </td>
            </tr>
            <tr>
              <td className="py-2 font-bold text-terracotta">{t('restToPay')}</td>
              <td className="py-2 text-right font-bold text-terracotta" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                {formatMoney(rest, settings.currency)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Signatures */}
        <div className="mt-12 flex justify-between text-sm">
          <div className="text-center">
            <div className="mb-1 h-12 w-44 border-b border-wood-medium" />
            <span className="text-xs text-wood-medium">{t('signClient')}</span>
          </div>
          <div className="text-center">
            <div className="mb-1 h-12 w-44 border-b border-wood-medium" />
            <span className="text-xs text-wood-medium">{t('signCashier')}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 border-t border-wood-cream pt-4 text-center text-[10px] text-wood-medium">
          <p>
            NIF: {settings.nif} · NIS: {settings.nis} · Art: {settings.article} · RC: {settings.rc}
          </p>
          <p className="mt-1">Merci de votre confiance — {settings.name}</p>
        </div>
      </div>
    )
  },
)
VersementPrint.displayName = 'VersementPrint'
