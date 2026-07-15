import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { BonCommande } from '@/types'
import api from '@/utils/api'
import { uid } from '@/utils/helpers'

interface BonCommandeState {
  bonCommandes: BonCommande[]
  loadFromServer?: () => Promise<void>
  addBonCommande: (data: Omit<BonCommande, 'id' | 'reference' | 'createdAt'>) => Promise<BonCommande>
  updateBonCommande: (id: string, data: Partial<BonCommande>) => Promise<void>
  deleteBonCommande: (id: string) => Promise<void>
}

const nextRef = (list: BonCommande[]): string => {
  const year = new Date().getFullYear()
  const n = list.length + 1
  return `BC-${year}-${String(n).padStart(3, '0')}`
}

export const useBonCommandeStore = create<BonCommandeState>()(
  persist(
    (set, get) => ({
      bonCommandes: [],
      loadFromServer: async () => {
        try {
          const bonCommandes = await api.getBonCommandes()
          set(() => ({ bonCommandes: bonCommandes || [] }))
        } catch (e) {
          console.error('Failed to load bons de commande:', e)
        }
      },
      addBonCommande: async (data) => {
        const bc: BonCommande = {
          ...data,
          id: uid('bc'),
          reference: nextRef(get().bonCommandes),
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ bonCommandes: [bc, ...s.bonCommandes] }))
        try {
          await api.createBonCommande(bc)
        } catch (e) {
          console.error('Failed to create bon de commande:', e)
        }
        return bc
      },
      updateBonCommande: async (id, data) => {
        set((s) => ({
          bonCommandes: s.bonCommandes.map((b) => (b.id === id ? { ...b, ...data } : b)),
        }))
        const updated = get().bonCommandes.find((b) => b.id === id)
        try {
          if (updated) await api.updateBonCommande(id, updated)
        } catch (e) {
          console.error('Failed to update bon de commande:', e)
        }
      },
      deleteBonCommande: async (id) => {
        set((s) => ({ bonCommandes: s.bonCommandes.filter((b) => b.id !== id) }))
        try {
          await api.deleteBonCommande(id)
        } catch (e) {
          console.error('Failed to delete bon de commande:', e)
        }
      },
    }),
    { name: 'cosmetics-boncommandes' },
  ),
)
