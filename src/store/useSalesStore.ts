import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Sale, Payment } from '@/types'
import { INITIAL_SALES } from '@/data/initialData'
import api from '@/utils/api'
import { uid, round2 } from '@/utils/helpers'
import { normalizeSales } from '@/utils/migrations'

interface SalesState {
  sales: Sale[]
  loadFromServer?: () => Promise<void>
  addSale: (data: Omit<Sale, 'id' | 'reference' | 'createdAt'>) => Promise<Sale>
  updateSale: (id: string, data: Partial<Sale>) => Promise<void>
  deleteSale: (id: string) => Promise<void>
  addPayment: (saleId: string, amount: number, date: string, note?: string) => Promise<void>
}

const nextRef = (sales: Sale[]): string => {
  const year = new Date().getFullYear()
  const n = sales.length + 1
  return `VTE-${year}-${String(n).padStart(3, '0')}`
}

export const useSalesStore = create<SalesState>()(
  persist(
    (set, get) => ({
      sales: INITIAL_SALES,
      loadFromServer: async () => {
        try {
          const sales = normalizeSales(await api.getSales())
          set(() => ({ sales }))
        } catch (e) {
          console.error('Failed to load sales:', e)
        }
      },
      addSale: async (data) => {
        const sale: Sale = {
          ...data,
          id: uid('sa'),
          reference: nextRef(get().sales),
          createdAt: new Date().toISOString(),
        }
        // Apply locally first (offline-tolerant), then sync to server.
        set((s) => ({ sales: [sale, ...s.sales] }))
        try {
          await api.createSale(sale)
        } catch (e) {
          console.error('Failed to create sale:', e)
        }
        return sale
      },
      updateSale: async (id, data) => {
        set((s) => ({ sales: s.sales.map((p) => (p.id === id ? { ...p, ...data } : p)) }))
        const updated = get().sales.find((p) => p.id === id)
        try {
          if (updated) await api.updateSale(id, updated)
        } catch (e) {
          console.error('Failed to update sale:', e)
        }
      },
      deleteSale: async (id) => {
        set((s) => ({ sales: s.sales.filter((p) => p.id !== id) }))
        try {
          await api.deleteSale(id)
        } catch (e) {
          console.error('Failed to delete sale:', e)
        }
      },
      addPayment: async (saleId, amount, date, note) => {
        set((s) => ({
          sales: s.sales.map((sale) => {
            if (sale.id !== saleId) return sale
            const payment: Payment = { id: uid('pay'), amount, date, note }
            return { ...sale, paid: round2(sale.paid + amount), payments: [...sale.payments, payment] }
          }),
        }))
        const sale = get().sales.find((s) => s.id === saleId)
        try {
          if (sale) await api.updateSale(saleId, sale)
        } catch (e) {
          console.error('Failed to add payment:', e)
        }
      },
    }),
    {
      name: 'cosmetics-sales',
      version: 1,
      migrate: (persisted: any, _version) => {
        if (persisted?.sales) persisted.sales = normalizeSales(persisted.sales)
        return persisted
      },
    },
  ),
)
