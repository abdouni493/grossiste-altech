import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Expense } from '@/types'
import { INITIAL_EXPENSES } from '@/data/initialData'
import api from '@/utils/api'
import { uid } from '@/utils/helpers'

interface ExpenseState {
  expenses: Expense[]
  loadFromServer?: () => Promise<void>
  addExpense: (data: Omit<Expense, 'id' | 'createdAt'>) => Promise<Expense>
  updateExpense: (id: string, data: Partial<Expense>) => Promise<void>
  deleteExpense: (id: string) => Promise<void>
}

export const useExpenseStore = create<ExpenseState>()(
  persist(
    (set, get) => ({
      expenses: INITIAL_EXPENSES,
      loadFromServer: async () => {
        try {
          const expenses = await api.getExpenses()
          set(() => ({ expenses }))
        } catch (e) {
          console.error('Failed to load expenses:', e)
        }
      },
      addExpense: async (data) => {
        const expense: Expense = { ...data, id: uid('e'), createdAt: new Date().toISOString() }
        set((s) => ({ expenses: [expense, ...s.expenses] }))
        try {
          await api.createExpense(expense)
        } catch (e) {
          console.error('Failed to create expense:', e)
        }
        return expense
      },
      updateExpense: async (id, data) => {
        set((s) => ({ expenses: s.expenses.map((e) => (e.id === id ? { ...e, ...data } : e)) }))
        const updated = get().expenses.find((e) => e.id === id)
        try {
          if (updated) await api.updateExpense(id, updated)
        } catch (e) {
          console.error('Failed to update expense:', e)
        }
      },
      deleteExpense: async (id) => {
        set((s) => ({ expenses: s.expenses.filter((e) => e.id !== id) }))
        try {
          await api.deleteExpense(id)
        } catch (e) {
          console.error('Failed to delete expense:', e)
        }
      },
    }),
    { name: 'cosmetics-expenses' },
  ),
)
