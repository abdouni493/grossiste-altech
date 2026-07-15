import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Client } from '@/types'
import { INITIAL_CLIENTS } from '@/data/initialData'
import api from '@/utils/api'
import { uid } from '@/utils/helpers'
import { normalizeClients } from '@/utils/migrations'

interface ClientState {
  clients: Client[]
  loadFromServer?: () => Promise<void>
  addClient: (data: Omit<Client, 'id' | 'createdAt'>) => Promise<Client>
  updateClient: (id: string, data: Partial<Client>) => Promise<void>
  deleteClient: (id: string) => Promise<void>
}

export const useClientStore = create<ClientState>()(
  persist(
    (set, get) => ({
      clients: INITIAL_CLIENTS,
      loadFromServer: async () => {
        try {
          const clients = normalizeClients(await api.getClients())
          set(() => ({ clients }))
        } catch (e) {
          console.error('Failed to load clients:', e)
        }
      },
      addClient: async (data) => {
        const client: Client = { ...data, id: uid('c'), createdAt: new Date().toISOString() }
        set((s) => ({ clients: [client, ...s.clients] }))
        try {
          await api.createClient(client)
        } catch (e) {
          console.error('Failed to create client:', e)
        }
        return client
      },
      updateClient: async (id, data) => {
        set((s) => ({ clients: s.clients.map((c) => (c.id === id ? { ...c, ...data } : c)) }))
        const updated = get().clients.find((c) => c.id === id)
        try {
          if (updated) await api.updateClient(id, updated)
        } catch (e) {
          console.error('Failed to update client:', e)
        }
      },
      deleteClient: async (id) => {
        set((s) => ({ clients: s.clients.filter((c) => c.id !== id) }))
        try {
          await api.deleteClient(id)
        } catch (e) {
          console.error('Failed to delete client:', e)
        }
      },
    }),
    {
      name: 'cosmetics-clients',
      version: 1,
      migrate: (persisted: any, _version) => {
        if (persisted?.clients) persisted.clients = normalizeClients(persisted.clients)
        return persisted
      },
    },
  ),
)
