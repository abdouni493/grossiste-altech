import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CaisseTransaction } from '@/types'
import { uid } from '@/utils/helpers'
import api from '@/utils/api'

interface CaisseState {
  transactions: CaisseTransaction[]
  loadFromServer: () => Promise<void>
  addTransaction: (data: Omit<CaisseTransaction, 'id' | 'createdAt'>) => Promise<CaisseTransaction>
  updateTransaction: (id: string, data: Partial<CaisseTransaction>) => Promise<void>
  deleteTransaction: (id: string) => Promise<void>
}

export const useCaisseStore = create<CaisseState>()(
  persist(
    (set, get) => ({
      transactions: [],
      loadFromServer: async () => {
        try {
          const data = await api.getCaisse()
          set({ transactions: data || [] })
        } catch (e) {
          console.error('Failed to load caisse:', e)
        }
      },
      addTransaction: async (data) => {
        const tx: CaisseTransaction = { ...data, id: uid('cx'), createdAt: new Date().toISOString() }
        set((s) => ({ transactions: [tx, ...s.transactions] }))
        try {
          await api.createCaisse(tx)
        } catch (e) {
          console.error('Failed to add transaction:', e)
        }
        return tx
      },
      updateTransaction: async (id, data) => {
        set((s) => ({ transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...data } : t)) }))
        const updated = get().transactions.find((t) => t.id === id)
        try {
          if (updated) await api.updateCaisse(id, updated)
        } catch (e) {
          console.error('Failed to update transaction:', e)
        }
      },
      deleteTransaction: async (id) => {
        set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) }))
        try {
          await api.deleteCaisse(id)
        } catch (e) {
          console.error('Failed to delete transaction:', e)
        }
      },
    }),
    { name: 'cosmetics-caisse' },
  ),
)
