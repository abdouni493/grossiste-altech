// ============================================================================
// Belle Cosmétiques — Core domain types
// ============================================================================

export type Lang = 'fr' | 'ar'

export type PaymentStatus = 'paid' | 'partial' | 'unpaid'

/** Wholesale price tier: 1 = Détail, 2 = Gros, 3 = Revendeur. */
export type PriceTier = 1 | 2 | 3

// ----------------------------------------------------------------------------
// Auth / Users
// ----------------------------------------------------------------------------

export interface AppUser {
  id: string
  fullName: string
  username: string
  email: string
  password: string
  role: string
  permissions: Permissions | 'ALL'
  isDemo?: boolean
}

/** A permission set: which modules are enabled and which actions inside them. */
export type ModuleKey =
  | 'dashboard'
  | 'stock'
  | 'purchase'
  | 'pos'
  | 'sales'
  | 'bonCommande'
  | 'clients'
  | 'suppliers'
  | 'workers'
  | 'expenses'
  | 'caisse'
  | 'analyse'
  | 'reports'
  | 'settings'

export type ActionKey = 'view' | 'create' | 'edit' | 'delete' | 'print' | 'pay'

export type Permissions = {
  [key in ModuleKey]?: {
    enabled: boolean
    actions: ActionKey[]
  }
}

// ----------------------------------------------------------------------------
// Products / Stock
// ----------------------------------------------------------------------------

export interface Product {
  id: string
  name: string
  description: string
  barcode: string
  brand: string
  category: string
  purchasePrice: number
  /** Prix 1 — Détail (retail). */
  priceDetail: number
  /** Prix 2 — Gros (wholesale). */
  priceGros: number
  /** Prix 3 — Revendeur (reseller). */
  priceRevendeur: number
  quantity: number // current quantity in stock
  minQuantity: number // alert threshold
  hasExpiration?: boolean // whether this product tracks an expiration date
  expirationDate?: string // ISO / YYYY-MM-DD date when the product expires
  createdAt: string
}

// ----------------------------------------------------------------------------
// Purchases
// ----------------------------------------------------------------------------

export interface PurchaseLine {
  productId: string
  productName: string
  barcode: string
  quantity: number
  purchasePrice: number
  /** A purchase sets all three sale prices of the product. */
  priceDetail: number
  priceGros: number
  priceRevendeur: number
  minQuantity: number
  hasExpiration?: boolean
  expirationDate?: string
}

export interface Payment {
  id: string
  amount: number
  date: string
  note?: string
}

export interface Purchase {
  id: string
  reference: string
  supplierId: string | null
  supplierName: string
  lines: PurchaseLine[]
  total: number
  paid: number
  payments: Payment[]
  date: string
  createdAt: string
}

// ----------------------------------------------------------------------------
// Sales
// ----------------------------------------------------------------------------

export interface SaleLine {
  productId: string
  productName: string
  barcode: string
  quantity: number
  unitPrice: number
  /** The price tier used to price this line. */
  priceTier: PriceTier
}

export interface Sale {
  id: string
  reference: string
  clientId: string | null
  clientName: string
  /** The price tier applied to the sale as a whole. */
  priceTier: PriceTier
  lines: SaleLine[]
  subtotal: number
  discount: number
  total: number
  paid: number
  payments: Payment[]
  date: string
  createdAt: string
}

// ----------------------------------------------------------------------------
// Clients
// ----------------------------------------------------------------------------

export interface Client {
  id: string
  name: string
  phone: string
  /** Wholesale price tier applied automatically to this client's sales (default 1). */
  priceTier: PriceTier
  address?: string
  activity?: string
  createdAt: string
}

// ----------------------------------------------------------------------------
// Bons de commande (client order forms)
// ----------------------------------------------------------------------------

export type BonCommandeStatus = 'pending' | 'delivered' | 'cancelled'

export interface BonCommandeLine {
  productId: string
  productName: string
  barcode: string
  quantity: number
  unitPrice: number
  priceTier: PriceTier
}

export interface BonCommande {
  id: string
  reference: string
  clientId: string | null
  clientName: string
  priceTier: PriceTier
  lines: BonCommandeLine[]
  total: number
  status: BonCommandeStatus
  note?: string
  date: string
  /** Set to the created Sale id once the order is converted into a sale. */
  saleId?: string
  createdAt: string
}

// ----------------------------------------------------------------------------
// Suppliers
// ----------------------------------------------------------------------------

export interface Supplier {
  id: string
  name: string
  phone: string
  address: string
  createdAt: string
}

// ----------------------------------------------------------------------------
// Workers
// ----------------------------------------------------------------------------

export type SalaryType = 'monthly' | 'daily'

export interface WorkerAdvance {
  id: string
  date: string
  description: string
  amount: number
  deducted: boolean
}

export interface WorkerAbsence {
  id: string
  date: string
  description: string
  cost: number
}

export interface WorkerPayment {
  id: string
  period: string // e.g. "2026-06"
  baseSalary: number
  absencesDeducted: number
  advancesDeducted: number
  amount: number
  date: string
  note?: string
}

export interface Worker {
  id: string
  fullName: string
  birthDate: string
  idCard: string
  phone: string
  role: string
  hasSalary: boolean
  salaryType: SalaryType
  salaryAmount: number
  hasAccount: boolean
  email: string
  username: string
  password: string
  permissions: Permissions
  startDate: string
  active: boolean
  advances: WorkerAdvance[]
  absences: WorkerAbsence[]
  payments: WorkerPayment[]
  createdAt: string
}

// ----------------------------------------------------------------------------
// Expenses
// ----------------------------------------------------------------------------

export interface Expense {
  id: string
  name: string
  description: string
  amount: number
  date: string
  createdAt: string
}

// ----------------------------------------------------------------------------
// Caisse (Treasury / Cash register)
// ----------------------------------------------------------------------------

export type CaisseType = 'deposit' | 'withdrawal'

/** A manual cash movement registered directly in the Caisse. */
export interface CaisseTransaction {
  id: string
  type: CaisseType
  amount: number
  description: string
  date: string
  createdAt: string
}

// ----------------------------------------------------------------------------
// Settings
// ----------------------------------------------------------------------------

export interface StoreSettings {
  logo: string // base64 or empty
  name: string
  description: string
  email: string
  phone: string
  address: string
  nif: string
  nis: string
  article: string
  rc: string
  currency: string
}
