import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AppUser } from '@/types'
import { DEMO_ADMIN } from '@/data/initialData'
import api from '@/utils/api'
import { uid } from '@/utils/helpers'

interface AuthState {
  users: AppUser[]
  currentUser: AppUser | null
  /** Whether we've finished checking the server for existing accounts (runtime-only, never persisted). */
  authLoaded: boolean
  loadFromServer?: () => Promise<void>
  login: (identifier: string, password: string) => AppUser | null
  loginDemo: () => void
  createAdmin: (data: { fullName: string; username: string; email: string; password: string }) => AppUser
  logout: () => void
  updateAccount: (data: Partial<Pick<AppUser, 'fullName' | 'username' | 'email' | 'password'>>) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      users: DEMO_ADMIN ? [DEMO_ADMIN] : [],
      currentUser: null,
      authLoaded: false,
      loadFromServer: async () => {
        try {
          const serverUsers: AppUser[] = (await api.getUsers()) || []
          // Union server ∪ local by id (server wins for shared ids). This makes the
          // "an admin already exists" check survive localStorage clears and hold
          // across devices, so the create-admin option is truly one-time.
          const byId = new Map<string, AppUser>()
          for (const u of get().users) byId.set(u.id, u)
          for (const u of serverUsers) byId.set(u.id, u)
          set({ users: [...byId.values()] })
          // Best-effort: push any local-only accounts the server never received
          // (e.g. created while the server was offline).
          const serverIds = new Set(serverUsers.map((u) => u.id))
          for (const u of get().users) {
            if (!serverIds.has(u.id) && !u.isDemo) {
              api.createUser(u).catch((e) => console.error('Failed to sync user:', e))
            }
          }
        } catch (e) {
          // Server unreachable → fall back to the locally persisted users list.
          console.error('Failed to load auth data:', e)
        } finally {
          set({ authLoaded: true })
        }
      },
      login: (identifier, password) => {
        const id = identifier.trim().toLowerCase()
        const user = get().users.find(
          (u) =>
            (u.email.toLowerCase() === id || u.username.toLowerCase() === id) &&
            u.password === password,
        )
        if (user) set({ currentUser: user })
        return user ?? null
      },
      loginDemo: () => {
        api
          .loginDemo()
          .then((user: AppUser) => set({ currentUser: user, users: [...get().users, user] }))
          .catch((e) => console.error('Demo login failed:', e))
      },
      createAdmin: ({ fullName, username, email, password }) => {
        const user: AppUser = {
          id: uid('user'),
          fullName,
          username,
          email,
          password,
          role: 'Administrateur',
          permissions: 'ALL',
        }
        // Local first (offline-tolerant), then persist to the server so the
        // account — and the "admin exists" flag — survive beyond this browser.
        set((s) => ({ users: [...s.users, user] }))
        api.createUser(user).catch((e) => console.error('Failed to persist admin:', e))
        return user
      },
      logout: () => set({ currentUser: null }),
      updateAccount: (data) => {
        const current = get().currentUser
        if (!current) return
        const updated = { ...current, ...data }
        set((s) => ({
          currentUser: updated,
          users: s.users.map((u) => (u.id === updated.id ? updated : u)),
        }))
        // Persist the full merged account (the server upsert replaces the whole record).
        api.updateUser(updated.id, updated).catch((e) => console.error('Failed to update account:', e))
      },
    }),
    {
      name: 'cosmetics-auth',
      // Only persist actual data; authLoaded must reset to false on every reload
      // so we always re-check the server before offering to create an admin.
      partialize: (s) => ({ users: s.users, currentUser: s.currentUser }),
    },
  ),
)
