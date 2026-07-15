import { clsx } from '@/utils/clsx'
import { Badge } from '@/components/ui/Badge'
import { useTranslation } from '@/i18n/useTranslation'
import { PRICE_TIERS, TIER_KEYS, tierTone } from '@/utils/helpers'
import type { PriceTier } from '@/types'

const activeClasses: Record<PriceTier, string> = {
  1: 'border-blue-500/50 bg-blue-500/10 text-blue-700',
  2: 'border-gold/50 bg-gold/15 text-[#8a6420]',
  3: 'border-violet-500/50 bg-violet-500/10 text-violet-700',
}

/** Three big toggle buttons to pick a price tier. */
export const TierSelector = ({
  value,
  onChange,
  className,
  size = 'md',
}: {
  value: PriceTier
  onChange: (tier: PriceTier) => void
  className?: string
  size?: 'sm' | 'md'
}) => {
  const { t } = useTranslation()
  return (
    <div className={clsx('grid grid-cols-3 gap-2', className)}>
      {PRICE_TIERS.map((tier) => {
        const active = value === tier
        return (
          <button
            key={tier}
            type="button"
            onClick={() => onChange(tier)}
            className={clsx(
              'flex flex-col items-center rounded-xl border text-center transition',
              size === 'sm' ? 'px-1.5 py-1.5' : 'px-2 py-2.5',
              active
                ? activeClasses[tier]
                : 'border-wood-light/40 bg-white/70 text-wood-medium hover:bg-wood-cream',
            )}
          >
            <span className={clsx('font-bold', size === 'sm' ? 'text-xs' : 'text-sm')}>
              {t('price')} {tier}
            </span>
            <span className="text-[11px]">{t(TIER_KEYS[tier])}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Small colour-coded badge naming a price tier. */
export const TierBadge = ({ tier, className }: { tier: PriceTier; className?: string }) => {
  const { t } = useTranslation()
  return (
    <Badge tone={tierTone(tier)} className={className}>
      {t(TIER_KEYS[tier])}
    </Badge>
  )
}
