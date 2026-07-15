import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product } from '@/types'
import { INITIAL_PRODUCTS, INITIAL_BRANDS, INITIAL_CATEGORIES } from '@/data/initialData'
import api from '@/utils/api'
import { uid } from '@/utils/helpers'
import { normalizeProducts } from '@/utils/migrations'

interface ProductState {
  products: Product[]
  brands: string[]
  categories: string[]
  loadFromServer?: () => Promise<void>
  addProduct: (data: Omit<Product, 'id' | 'createdAt'>) => Promise<Product>
  updateProduct: (id: string, data: Partial<Product>) => Promise<void>
  deleteProduct: (id: string) => Promise<void>
  /** Increase stock + refresh prices/min (and optional expiration) after a purchase line. */
  receiveStock: (
    productId: string,
    qty: number,
    patch: {
      purchasePrice: number
      priceDetail: number
      priceGros: number
      priceRevendeur: number
      minQuantity: number
      hasExpiration?: boolean
      expirationDate?: string
    },
  ) => Promise<void>
  /** Decrease stock after a sale. */
  reduceStock: (productId: string, qty: number) => Promise<void>
  addBrand: (name: string) => void
  addCategory: (name: string) => void
}

const uniq = (arr: (string | undefined | null)[]): string[] =>
  Array.from(new Set(arr.filter((x): x is string => !!x && x.trim().length > 0)))

/** Fire-and-forget push of the shared brand/category lists to the server. */
function pushMeta(brands: string[], categories: string[]) {
  api.updateMeta({ brands, categories }).catch((e) => console.error('Failed to sync meta:', e))
}

export const useProductStore = create<ProductState>()(
  persist(
    (set, get) => ({
      products: INITIAL_PRODUCTS,
      brands: INITIAL_BRANDS,
      categories: INITIAL_CATEGORIES,
      loadFromServer: async () => {
        try {
          const [rawProducts, meta] = await Promise.all([
            api.getProducts(),
            api.getMeta().catch(() => null),
          ])
          const products = normalizeProducts(rawProducts)
          set((s) => {
            const brands = uniq([
              ...(s.brands ?? []),
              ...((meta?.brands as string[]) ?? []),
              ...products.map((p: Product) => p.brand),
            ])
            const categories = uniq([
              ...(s.categories ?? []),
              ...((meta?.categories as string[]) ?? []),
              ...products.map((p: Product) => p.category),
            ])
            return { products, brands, categories }
          })
        } catch (e) {
          console.error('Failed to load products:', e)
        }
      },
      addProduct: async (data) => {
        const product: Product = { ...data, id: uid('p'), createdAt: new Date().toISOString() }
        set((s) => ({ products: [product, ...s.products] }))
        try {
          await api.createProduct(product)
        } catch (e) {
          console.error('Failed to create product:', e)
        }
        return product
      },
      updateProduct: async (id, data) => {
        set((s) => ({
          products: s.products.map((p) => (p.id === id ? { ...p, ...data } : p)),
        }))
        const updated = get().products.find((p) => p.id === id)
        try {
          if (updated) await api.updateProduct(id, updated)
        } catch (e) {
          console.error('Failed to update product:', e)
        }
      },
      deleteProduct: async (id) => {
        set((s) => ({ products: s.products.filter((p) => p.id !== id) }))
        try {
          await api.deleteProduct(id)
        } catch (e) {
          console.error('Failed to delete product:', e)
        }
      },
      receiveStock: async (productId, qty, patch) => {
        set((s) => {
          const product = s.products.find((p) => p.id === productId)
          if (!product) return s
          const newQty = product.quantity + qty
          return {
            products: s.products.map((p) =>
              p.id === productId
                ? {
                    ...p,
                    quantity: newQty,
                    purchasePrice: patch.purchasePrice,
                    priceDetail: patch.priceDetail,
                    priceGros: patch.priceGros,
                    priceRevendeur: patch.priceRevendeur,
                    minQuantity: patch.minQuantity,
                    ...(patch.hasExpiration !== undefined ? { hasExpiration: patch.hasExpiration } : {}),
                    ...(patch.hasExpiration
                      ? { expirationDate: patch.expirationDate }
                      : patch.hasExpiration === false
                        ? { expirationDate: undefined }
                        : {}),
                  }
                : p,
            ),
          }
        })
        const product = get().products.find((p) => p.id === productId)
        try {
          if (product) await api.updateProduct(productId, product)
        } catch (e) {
          console.error('Failed to receive stock:', e)
        }
      },
      reduceStock: async (productId, qty) => {
        const product = get().products.find((p) => p.id === productId)
        const newQty = Math.max(0, (product?.quantity ?? 0) - qty)
        set((s) => ({
          products: s.products.map((p) =>
            p.id === productId ? { ...p, quantity: newQty } : p,
          ),
        }))
        const updated = get().products.find((p) => p.id === productId)
        try {
          if (updated) await api.updateProduct(productId, updated)
        } catch (e) {
          console.error('Failed to reduce stock:', e)
        }
      },
      addBrand: (name) =>
        set((s) => {
          if (s.brands.includes(name)) return s
          const brands = [...s.brands, name]
          pushMeta(brands, s.categories)
          return { brands }
        }),
      addCategory: (name) =>
        set((s) => {
          if (s.categories.includes(name)) return s
          const categories = [...s.categories, name]
          pushMeta(s.brands, categories)
          return { categories }
        }),
    }),
    {
      name: 'cosmetics-products',
      version: 1,
      migrate: (persisted: any, _version) => {
        if (persisted?.products) persisted.products = normalizeProducts(persisted.products)
        return persisted
      },
    },
  ),
)
