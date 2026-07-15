import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Supplier } from '@/types'
import { INITIAL_SUPPLIERS } from '@/data/initialData'
import api from '@/utils/api'
import { uid } from '@/utils/helpers'

interface SupplierState {
  suppliers: Supplier[]
  loadFromServer?: () => Promise<void>
  addSupplier: (data: Omit<Supplier, 'id' | 'createdAt'>) => Promise<Supplier>
  updateSupplier: (id: string, data: Partial<Supplier>) => Promise<void>
  deleteSupplier: (id: string) => Promise<void>
}

export const useSupplierStore = create<SupplierState>()(
  persist(
    (set, get) => ({
      suppliers: INITIAL_SUPPLIERS,
      loadFromServer: async () => {
        try {
          const suppliers = await api.getSuppliers()
          set(() => ({ suppliers }))
        } catch (e) {
          console.error('Failed to load suppliers:', e)
        }
      },
      addSupplier: async (data) => {
        const supplier: Supplier = { ...data, id: uid('s'), createdAt: new Date().toISOString() }
        set((s) => ({ suppliers: [supplier, ...s.suppliers] }))
        try {
          await api.createSupplier(supplier)
        } catch (e) {
          console.error('Failed to create supplier:', e)
        }
        return supplier
      },
      updateSupplier: async (id, data) => {
        set((s) => ({ suppliers: s.suppliers.map((c) => (c.id === id ? { ...c, ...data } : c)) }))
        const updated = get().suppliers.find((c) => c.id === id)
        try {
          if (updated) await api.updateSupplier(id, updated)
        } catch (e) {
          console.error('Failed to update supplier:', e)
        }
      },
      deleteSupplier: async (id) => {
        set((s) => ({ suppliers: s.suppliers.filter((c) => c.id !== id) }))
        try {
          await api.deleteSupplier(id)
        } catch (e) {
          console.error('Failed to delete supplier:', e)
        }
      },
    }),
    { name: 'cosmetics-suppliers' },
  ),
)
