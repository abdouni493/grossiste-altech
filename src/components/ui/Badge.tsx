import type { ReactNode } from 'react'
import { clsx } from '@/utils/clsx'

export type Tone =
  | 'paid'
  | 'partial'
  | 'unpaid'
  | 'neutral'
  | 'gold'
  | 'info'
  | 'sage'
  | 'violet'

const tones: Record<Tone, string> = {
  paid: 'bg-green-50 text-green-700 border-green-200/60',
  partial: 'bg-amber-50 text-amber-800 border-amber-200/60',
  unpaid: 'bg-red-50 text-red-700 border-red-200/60',
  neutral: 'bg-slate-50 text-slate-700 border-slate-200/60',
  gold: 'bg-blue-50 text-blue-700 border-blue-200/60',
  info: 'bg-sky-50 text-sky-700 border-sky-200/60',
  sage: 'bg-green-50 text-green-700 border-green-200/60',
  violet: 'bg-indigo-50 text-indigo-700 border-indigo-200/60',
}

export const Badge = ({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: Tone
  children: ReactNode
  className?: string
}) => (
  <span
    className={clsx(
      'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
      tones[tone],
      className,
    )}
  >
    {children}
  </span>
)

export const statusTone = (status: 'paid' | 'partial' | 'unpaid'): Tone => status
