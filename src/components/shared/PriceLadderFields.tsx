import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { useTranslation } from '@/i18n/useTranslation'
import { priceWarnings } from '@/utils/helpers'

export interface PriceLadderValue {
  purchasePrice: number
  priceDetail: number
  priceGros: number
  priceRevendeur: number
}

interface Props {
  value: PriceLadderValue
  onChange: (patch: Partial<PriceLadderValue>) => void
  /** Show the purchase-price input (hidden where it is edited elsewhere). */
  showPurchase?: boolean
  /** Layout: 4-up grid (default) or a single column. */
  columns?: 2 | 4
}

const tierAccent = {
  detail: 'text-blue-700',
  gros: 'text-[#8a6420]',
  rev: 'text-violet-700',
} as const

/**
 * The three-tier price editor shared by the purchase modal and the Stock
 * "Modifier les prix" modal. Smart-assist mirrors Prix 1 → Gros/Revendeur until
 * those are edited, and surfaces coherence warnings (never blocking).
 */
export const PriceLadderFields = ({ value, onChange, showPurchase = true, columns = 4 }: Props) => {
  const { t } = useTranslation()
  const { purchasePrice, priceDetail, priceGros, priceRevendeur } = value
  const [grosTouched, setGrosTouched] = useState(priceGros !== priceDetail)
  const [revTouched, setRevTouched] = useState(priceRevendeur !== priceDetail)

  const setDetail = (v: number) => {
    const patch: Partial<PriceLadderValue> = { priceDetail: v }
    if (!grosTouched) patch.priceGros = v
    if (!revTouched) patch.priceRevendeur = v
    onChange(patch)
  }

  const warnings = priceWarnings(purchasePrice, priceDetail, priceGros, priceRevendeur)
  const grid = columns === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'

  return (
    <div>
      <div className={`grid gap-2 ${grid}`}>
        {showPurchase && (
          <label className="text-xs text-wood-medium">
            {t('purchasePrice')}
            <input
              type="number"
              step="0.01"
              min={0}
              value={purchasePrice}
              onChange={(e) => onChange({ purchasePrice: Number(e.target.value) })}
              className="input-wood mt-0.5 py-1.5"
            />
          </label>
        )}
        <label className={`text-xs font-medium ${tierAccent.detail}`}>
          {t('price1')}
          <input
            type="number"
            step="0.01"
            min={0}
            value={priceDetail}
            onChange={(e) => setDetail(Number(e.target.value))}
            className="input-wood mt-0.5 py-1.5"
          />
        </label>
        <label className={`text-xs font-medium ${tierAccent.gros}`}>
          {t('price2')}
          <input
            type="number"
            step="0.01"
            min={0}
            value={priceGros}
            onChange={(e) => {
              setGrosTouched(true)
              onChange({ priceGros: Number(e.target.value) })
            }}
            className="input-wood mt-0.5 py-1.5"
          />
        </label>
        <label className={`text-xs font-medium ${tierAccent.rev}`}>
          {t('price3')}
          <input
            type="number"
            step="0.01"
            min={0}
            value={priceRevendeur}
            onChange={(e) => {
              setRevTouched(true)
              onChange({ priceRevendeur: Number(e.target.value) })
            }}
            className="input-wood mt-0.5 py-1.5"
          />
        </label>
      </div>
      {warnings.length > 0 && (
        <ul className="mt-2 space-y-1">
          {warnings.map((w) => (
            <li key={w} className="flex items-center gap-1.5 text-[11px] font-medium text-orange-600">
              <AlertTriangle size={13} />
              {t(w)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
