const express = require('express')
const bodyParser = require('body-parser')
const cors = require('cors')
const fs = require('fs')
const path = require('path')
const { randomUUID } = require('crypto')

const DATA_FILE = path.join(__dirname, 'data.json')

function loadData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8')
    return JSON.parse(raw)
  } catch (e) {
    return {
      products: [],
      clients: [],
      suppliers: [],
      purchases: [],
      sales: [],
      workers: [],
      expenses: [],
      caisse: [],
      bonCommandes: [],
      users: [],
      meta: { brands: [], categories: [] },
      settings: null,
    }
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2))
}

const asTier = (v) => (v === 2 || v === 3 ? v : 1)

/**
 * One-time migration from the retail model (single `salePrice`) to the
 * wholesale model (three price tiers + client/sale price tier). Idempotent.
 */
function migrateData(db) {
  db.products = (db.products || []).map((p) => {
    const out = { ...p }
    if (out.priceDetail === undefined || out.priceGros === undefined || out.priceRevendeur === undefined) {
      const base = Number(out.salePrice != null ? out.salePrice : out.priceDetail) || 0
      out.priceDetail = out.priceDetail != null ? out.priceDetail : base
      out.priceGros = out.priceGros != null ? out.priceGros : base
      out.priceRevendeur = out.priceRevendeur != null ? out.priceRevendeur : base
    }
    delete out.salePrice
    return out
  })
  db.clients = (db.clients || []).map((c) => ({ ...c, priceTier: asTier(c.priceTier) }))
  db.sales = (db.sales || []).map((s) => ({
    ...s,
    priceTier: asTier(s.priceTier),
    lines: Array.isArray(s.lines) ? s.lines.map((l) => ({ ...l, priceTier: asTier(l.priceTier) })) : [],
  }))
  // Ensure new collections exist.
  if (!Array.isArray(db.bonCommandes)) db.bonCommandes = []
  if (!Array.isArray(db.caisse)) db.caisse = []
  if (!Array.isArray(db.users)) db.users = []
  if (!db.meta || typeof db.meta !== 'object') db.meta = { brands: [], categories: [] }
  return db
}

let DB = migrateData(loadData())
saveData(DB)

const app = express()
app.use(cors())
app.use(bodyParser.json())

function list(table) {
  return DB[table] || []
}

function insert(table, obj) {
  const id = obj.id || randomUUID()
  const item = { ...obj, id }
  DB[table] = [item, ...(DB[table] || [])]
  saveData(DB)
  return item
}

function upsert(table, id, obj) {
  const item = { ...obj, id }
  DB[table] = DB[table] || []
  const idx = DB[table].findIndex((r) => r.id === id)
  if (idx >= 0) DB[table][idx] = item
  else DB[table].push(item)
  saveData(DB)
  return item
}

function remove(table, id) {
  DB[table] = (DB[table] || []).filter((r) => r.id !== id)
  saveData(DB)
}

;['products','clients','suppliers','purchases','sales','workers','expenses','caisse','bonCommandes','users'].forEach((table) => {
  app.get(`/api/${table}`, (req, res) => res.json(list(table)))
  app.post(`/api/${table}`, (req, res) => {
    try {
      const obj = insert(table, req.body)
      res.json(obj)
    } catch (e) {
      res.status(500).json({ error: String(e) })
    }
  })
  app.put(`/api/${table}/:id`, (req, res) => {
    try {
      const obj = upsert(table, req.params.id, req.body)
      res.json(obj)
    } catch (e) {
      res.status(500).json({ error: String(e) })
    }
  })
  app.delete(`/api/${table}/:id`, (req, res) => {
    try {
      remove(table, req.params.id)
      res.json({ ok: true })
    } catch (e) {
      res.status(500).json({ error: String(e) })
    }
  })
})

app.get('/api/meta', (req, res) => res.json(DB.meta || { brands: [], categories: [] }))
app.post('/api/meta', (req, res) => {
  const incoming = req.body || {}
  DB.meta = {
    brands: Array.isArray(incoming.brands) ? incoming.brands : (DB.meta?.brands || []),
    categories: Array.isArray(incoming.categories) ? incoming.categories : (DB.meta?.categories || []),
  }
  saveData(DB)
  res.json(DB.meta)
})

app.get('/api/settings', (req, res) => res.json(DB.settings || null))
app.post('/api/settings', (req, res) => {
  DB.settings = req.body
  saveData(DB)
  res.json(DB.settings)
})

app.post('/api/auth/demo', (req, res) => {
  const demo = { id: 'admin-demo', fullName: 'Admin Démo', username: 'admin', email: 'admin@suppirette.com', password: 'demo2024', role: 'Administrateur', permissions: 'ALL', isDemo: true }
  // store as worker for persistence convenience
  upsert('workers', demo.id, demo)
  res.json(demo)
})

const PORT = process.env.PORT || 4000
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`))
