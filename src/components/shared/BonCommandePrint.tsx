import { forwardRef } from 'react'
import type { BonCommande, StoreSettings } from '@/types'
import { formatMoney, formatNumber, TIER_KEYS } from '@/utils/helpers'
import { useTranslation } from '@/i18n/useTranslation'
import { format } from 'date-fns'

interface BonCommandePrintProps {
  bon: BonCommande
  settings: StoreSettings
}

/** Printable A4 client order form ("Bon de Commande"). */
export const BonCommandePrint = forwardRef<HTMLDivElement, BonCommandePrintProps>(({ bon, settings }, ref) => {
  const { t } = useTranslation()
  const statusLabel =
    bon.status === 'delivered' ? t('statusDelivered') : bon.status === 'cancelled' ? t('statusCancelled') : t('statusPending')

  return (
    <div ref={ref} className="print-area mx-auto max-w-[800px] bg-white p-10 text-charcoal" style={{ fontFamily: 'Inter, sans-serif' }}>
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
          <h2 className="text-xl font-bold uppercase tracking-wide text-wood-warm">{t('bonCommande')}</h2>
          <p className="mt-1 text-sm font-semibold">{bon.reference}</p>
          <p className="text-xs text-wood-medium">{format(new Date(bon.date), 'dd/MM/yyyy')}</p>
          <p className="text-xs font-semibold text-wood-dark">{statusLabel}</p>
        </div>
      </div>

      {/* Client */}
      <div className="mt-6 rounded-lg bg-wood-cream/50 p-4">
        <p className="text-xs font-semibold uppercase text-wood-medium">{t('client')}</p>
        <p className="text-base font-bold text-wood-dark">{bon.clientName}</p>
        <p className="text-xs text-wood-medium">
          {t('tarif')}: {t(TIER_KEYS[bon.priceTier])}
        </p>
      </div>

      {/* Lines */}
      <table className="mt-6 w-full text-sm">
        <thead>
          <tr className="border-b-2 border-wood-warm text-left text-xs uppercase text-wood-medium">
            <th className="py-2">Désignation</th>
            <th className="py-2 text-center">Qté</th>
            <th className="py-2 text-right">Prix unitaire</th>
            <th className="py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {bon.lines.map((l, i) => (
            <tr key={i} className="border-b border-wood-cream">
              <td className="py-2 font-medium">{l.productName}</td>
              <td className="py-2 text-center">{formatNumber(l.quantity)}</td>
              <td className="py-2 text-right" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                {formatMoney(l.unitPrice, settings.currency)}
              </td>
              <td className="py-2 text-right font-semibold" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                {formatMoney(l.quantity * l.unitPrice, settings.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Total */}
      <div className="mt-6 flex justify-end">
        <div className="w-72 space-y-1.5 text-sm">
          <div className="flex justify-between border-t border-wood-warm pt-2 text-base font-bold text-wood-dark">
            <span>Total</span>
            <span style={{ fontFamily: 'JetBrains Mono, monospace' }}>{formatMoney(bon.total, settings.currency)}</span>
          </div>
        </div>
      </div>

      {/* Note */}
      {bon.note && (
        <div className="mt-4 rounded-lg bg-wood-cream/40 p-3 text-sm">
          <span className="font-semibold text-wood-medium">{t('orderNote')}: </span>
          {bon.note}
        </div>
      )}

      {/* Signatures */}
      <div className="mt-12 flex justify-between text-sm">
        <div className="text-center">
          <div className="mb-1 h-12 w-44 border-b border-wood-medium" />
          <span className="text-xs text-wood-medium">{t('signClient')}</span>
        </div>
        <div className="text-center">
          <div className="mb-1 h-12 w-44 border-b border-wood-medium" />
          <span className="text-xs text-wood-medium">{t('signManager')}</span>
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
})
BonCommandePrint.displayName = 'BonCommandePrint'
