import type { Product, Client, Sale, PriceTier } from '@/types'

/**
 * Data migrations from the retail model (single `salePrice`) to the wholesale
 * model (three price tiers + client/sale price tier). All normalizers are
 * idempotent so they are safe to run on already-migrated data.
 */

const asTier = (v: unknown): PriceTier => (v === 2 || v === 3 ? v : 1)

/** Legacy product had a single `salePrice`; split it into the three tiers. */
export function normalizeProduct(raw: any): Product {
  const p = { ...raw }
  if (p.priceDetail === undefined || p.priceGros === undefined || p.priceRevendeur === undefined) {
    const base = Number(p.salePrice ?? p.priceDetail ?? 0) || 0
    p.priceDetail = p.priceDetail ?? base
    p.priceGros = p.priceGros ?? base
    p.priceRevendeur = p.priceRevendeur ?? base
  }
  delete p.salePrice
  return p as Product
}

/** Legacy client had no price tier → default to Détail (1). */
export function normalizeClient(raw: any): Client {
  return { ...raw, priceTier: asTier(raw?.priceTier) } as Client
}

/** Legacy sale/line had no price tier → default to Détail (1). */
export function normalizeSale(raw: any): Sale {
  return {
    ...raw,
    priceTier: asTier(raw?.priceTier),
    lines: Array.isArray(raw?.lines)
      ? raw.lines.map((l: any) => ({ ...l, priceTier: asTier(l?.priceTier) }))
      : [],
  } as Sale
}

export const normalizeProducts = (arr: any[]): Product[] => (arr ?? []).map(normalizeProduct)
export const normalizeClients = (arr: any[]): Client[] => (arr ?? []).map(normalizeClient)
export const normalizeSales = (arr: any[]): Sale[] => (arr ?? []).map(normalizeSale)
