import {
  INITIAL_CATEGORIES,
  INITIAL_BRANDS,
  INITIAL_PRODUCTS,
  INITIAL_SUPPLIERS,
  INITIAL_CLIENTS,
  INITIAL_PURCHASES,
  INITIAL_SALES,
  INITIAL_WORKERS,
  INITIAL_EXPENSES,
  INITIAL_SETTINGS,
  DEMO_ADMIN
} from '@/data/initialData'

const LOCAL_STORAGE_KEY = 'gestigros-demo-db'

interface DbSchema {
  products: any[]
  clients: any[]
  suppliers: any[]
  purchases: any[]
  sales: any[]
  workers: any[]
  expenses: any[]
  caisse: any[]
  bonCommandes: any[]
  users: any[]
  meta: { brands: string[]; categories: string[] }
  settings: any
}

function getDb(): DbSchema {
  const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
  if (!raw) {
    const defaultDb: DbSchema = {
      products: INITIAL_PRODUCTS,
      clients: INITIAL_CLIENTS,
      suppliers: INITIAL_SUPPLIERS,
      purchases: INITIAL_PURCHASES,
      sales: INITIAL_SALES,
      workers: INITIAL_WORKERS,
      expenses: INITIAL_EXPENSES,
      caisse: [],
      bonCommandes: [],
      users: DEMO_ADMIN ? [DEMO_ADMIN] : [],
      meta: { brands: INITIAL_BRANDS, categories: INITIAL_CATEGORIES },
      settings: INITIAL_SETTINGS
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(defaultDb))
    return defaultDb
  }
  try {
    return JSON.parse(raw)
  } catch (e) {
    console.error('Failed to parse database from localStorage', e)
    return {
      products: INITIAL_PRODUCTS,
      clients: INITIAL_CLIENTS,
      suppliers: INITIAL_SUPPLIERS,
      purchases: INITIAL_PURCHASES,
      sales: INITIAL_SALES,
      workers: INITIAL_WORKERS,
      expenses: INITIAL_EXPENSES,
      caisse: [],
      bonCommandes: [],
      users: DEMO_ADMIN ? [DEMO_ADMIN] : [],
      meta: { brands: INITIAL_BRANDS, categories: INITIAL_CATEGORIES },
      settings: INITIAL_SETTINGS
    }
  }
}

function saveDb(db: DbSchema) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(db))
}

async function request(path: string, opts?: RequestInit) {
  console.log('Mock API request to path:', path, opts)
  return {}
}

async function createEntity(table: keyof DbSchema, data: any) {
  const db = getDb()
  const list = db[table] as any[]
  const item = { ...data, id: data.id || `mock-${Date.now()}` }
  db[table] = [item, ...list]
  saveDb(db)
  return item
}

async function updateEntity(table: keyof DbSchema, id: string, data: any) {
  const db = getDb()
  const list = db[table] as any[]
  const idx = list.findIndex((item) => item.id === id)
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...data }
  } else {
    list.push(data)
  }
  saveDb(db)
  return data
}

async function deleteEntity(table: keyof DbSchema, id: string) {
  const db = getDb()
  const list = db[table] as any[]
  db[table] = list.filter((item) => item.id !== id)
  saveDb(db)
  return { ok: true }
}

export const api = {
  request,
  createEntity,
  updateEntity,
  deleteEntity,

  // products
  getProducts: async () => getDb().products,
  createProduct: (data: any) => createEntity('products', data),
  updateProduct: (id: string, data: any) => updateEntity('products', id, data),
  deleteProduct: (id: string) => deleteEntity('products', id),

  // clients
  getClients: async () => getDb().clients,
  createClient: (data: any) => createEntity('clients', data),
  updateClient: (id: string, data: any) => updateEntity('clients', id, data),
  deleteClient: (id: string) => deleteEntity('clients', id),

  // suppliers
  getSuppliers: async () => getDb().suppliers,
  createSupplier: (data: any) => createEntity('suppliers', data),
  updateSupplier: (id: string, data: any) => updateEntity('suppliers', id, data),
  deleteSupplier: (id: string) => deleteEntity('suppliers', id),

  // purchases
  getPurchases: async () => getDb().purchases,
  createPurchase: (data: any) => createEntity('purchases', data),
  updatePurchase: (id: string, data: any) => updateEntity('purchases', id, data),
  deletePurchase: (id: string) => deleteEntity('purchases', id),

  // sales
  getSales: async () => getDb().sales,
  createSale: (data: any) => createEntity('sales', data),
  updateSale: (id: string, data: any) => updateEntity('sales', id, data),
  deleteSale: (id: string) => deleteEntity('sales', id),

  // workers
  getWorkers: async () => getDb().workers,
  createWorker: (data: any) => createEntity('workers', data),
  updateWorker: (id: string, data: any) => updateEntity('workers', id, data),
  deleteWorker: (id: string) => deleteEntity('workers', id),

  // expenses
  getExpenses: async () => getDb().expenses,
  createExpense: (data: any) => createEntity('expenses', data),
  updateExpense: (id: string, data: any) => updateEntity('expenses', id, data),
  deleteExpense: (id: string) => deleteEntity('expenses', id),

  // caisse
  getCaisse: async () => getDb().caisse,
  createCaisse: (data: any) => createEntity('caisse', data),
  updateCaisse: (id: string, data: any) => updateEntity('caisse', id, data),
  deleteCaisse: (id: string) => deleteEntity('caisse', id),

  // bons de commande
  getBonCommandes: async () => getDb().bonCommandes,
  createBonCommande: (data: any) => createEntity('bonCommandes', data),
  updateBonCommande: (id: string, data: any) => updateEntity('bonCommandes', id, data),
  deleteBonCommande: (id: string) => deleteEntity('bonCommandes', id),

  // meta (brands / categories shared lists)
  getMeta: async () => getDb().meta,
  updateMeta: async (data: any) => {
    const db = getDb()
    db.meta = {
      brands: Array.isArray(data.brands) ? data.brands : db.meta.brands,
      categories: Array.isArray(data.categories) ? data.categories : db.meta.categories,
    }
    saveDb(db)
    return db.meta
  },

  // settings
  getSettings: async () => getDb().settings,
  updateSettings: async (data: any) => {
    const db = getDb()
    db.settings = { ...db.settings, ...data }
    saveDb(db)
    return db.settings
  },

  // users (app accounts — admin creation persists here)
  getUsers: async () => getDb().users,
  createUser: (data: any) => createEntity('users', data),
  updateUser: (id: string, data: any) => updateEntity('users', id, data),
  deleteUser: (id: string) => deleteEntity('users', id),

  // auth demo
  loginDemo: async () => {
    const demo = DEMO_ADMIN || {
      id: 'user-demo-admin',
      fullName: 'Administrateur Démo',
      username: 'admin',
      email: 'admin@demo.com',
      password: 'admin',
      role: 'Administrateur',
      permissions: 'ALL',
      isDemo: true,
    }
    const db = getDb()
    if (!db.users.some((u) => u.id === demo.id)) {
      db.users.push(demo)
      saveDb(db)
    }
    return demo
  },
}

export default api
