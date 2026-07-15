import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  Worker,
  WorkerAdvance,
  WorkerAbsence,
  WorkerPayment,
  Permissions,
} from '@/types'
import { INITIAL_WORKERS, INITIAL_ROLES } from '@/data/initialData'
import api from '@/utils/api'
import { uid } from '@/utils/helpers'

interface WorkerState {
  workers: Worker[]
  roles: string[]
  loadFromServer?: () => Promise<void>
  addWorker: (data: Omit<Worker, 'id' | 'createdAt' | 'advances' | 'absences' | 'payments'>) => Promise<Worker>
  updateWorker: (id: string, data: Partial<Worker>) => Promise<void>
  deleteWorker: (id: string) => Promise<void>
  setPermissions: (id: string, permissions: Permissions) => Promise<void>
  addRole: (name: string) => void
  addAdvance: (workerId: string, advance: Omit<WorkerAdvance, 'id' | 'deducted'>) => Promise<void>
  addAbsence: (workerId: string, absence: Omit<WorkerAbsence, 'id'>) => Promise<void>
  addPayment: (workerId: string, payment: Omit<WorkerPayment, 'id'>) => Promise<void>
}

/** Persist the full worker entity (server upsert replaces the whole record). */
async function syncWorker(get: () => WorkerState, id: string, label: string) {
  const worker = get().workers.find((w) => w.id === id)
  try {
    if (worker) await api.updateWorker(id, worker)
  } catch (e) {
    console.error(label, e)
  }
}

export const useWorkerStore = create<WorkerState>()(
  persist(
    (set, get) => ({
      workers: INITIAL_WORKERS,
      roles: INITIAL_ROLES,
      loadFromServer: async () => {
        try {
          const [workers, roles] = await Promise.all([api.getWorkers(), Promise.resolve(INITIAL_ROLES)])
          set(() => ({ workers, roles }))
        } catch (e) {
          console.error('Failed to load workers:', e)
        }
      },
      addWorker: async (data) => {
        const worker: Worker = {
          ...data,
          id: uid('w'),
          advances: [],
          absences: [],
          payments: [],
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ workers: [worker, ...s.workers] }))
        try {
          await api.createWorker(worker)
        } catch (e) {
          console.error('Failed to create worker:', e)
        }
        return worker
      },
      updateWorker: async (id, data) => {
        set((s) => ({ workers: s.workers.map((w) => (w.id === id ? { ...w, ...data } : w)) }))
        await syncWorker(get, id, 'Failed to update worker:')
      },
      deleteWorker: async (id) => {
        set((s) => ({ workers: s.workers.filter((w) => w.id !== id) }))
        try {
          await api.deleteWorker(id)
        } catch (e) {
          console.error('Failed to delete worker:', e)
        }
      },
      setPermissions: async (id, permissions) => {
        set((s) => ({ workers: s.workers.map((w) => (w.id === id ? { ...w, permissions } : w)) }))
        await syncWorker(get, id, 'Failed to set permissions:')
      },
      addRole: (name) => set((s) => (s.roles.includes(name) ? s : { roles: [...s.roles, name] })),
      addAdvance: async (workerId, advance) => {
        set((s) => ({
          workers: s.workers.map((w) =>
            w.id === workerId
              ? { ...w, advances: [{ ...advance, id: uid('adv'), deducted: false }, ...w.advances] }
              : w,
          ),
        }))
        await syncWorker(get, workerId, 'Failed to add advance:')
      },
      addAbsence: async (workerId, absence) => {
        set((s) => ({
          workers: s.workers.map((w) =>
            w.id === workerId
              ? { ...w, absences: [{ ...absence, id: uid('abs') }, ...w.absences] }
              : w,
          ),
        }))
        await syncWorker(get, workerId, 'Failed to add absence:')
      },
      addPayment: async (workerId, payment) => {
        set((s) => ({
          workers: s.workers.map((w) => {
            if (w.id !== workerId) return w
            return {
              ...w,
              payments: [{ ...payment, id: uid('wp') }, ...w.payments],
              advances: w.advances.map((a) => ({ ...a, deducted: true })),
            }
          }),
        }))
        await syncWorker(get, workerId, 'Failed to add payment:')
      },
    }),
    { name: 'cosmetics-workers' },
  ),
)
