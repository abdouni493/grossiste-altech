// initialData.ts
// Pre-populated demo content for client-side execution in grossiste demo.

export const INITIAL_CATEGORIES: string[] = [
  'Maquillage',
  'Soins Visage',
  'Parfumerie',
  'Soins Capillaires',
  'Hygiène Corporelle'
]

export const INITIAL_BRANDS: string[] = [
  "L'Oréal",
  'Nivea',
  'Garnier',
  'Dior',
  'Chanel',
  'Avene',
  'La Roche-Posay'
]

export const INITIAL_PRODUCTS: any[] = [
  {
    id: 'p-1',
    name: 'Crème Hydratante Avene',
    description: 'Crème hydratante riche pour peaux sèches 50ml',
    barcode: '3282779003541',
    brand: 'Avene',
    category: 'Soins Visage',
    purchasePrice: 850,
    priceDetail: 1200,
    priceGros: 1050,
    priceRevendeur: 980,
    quantity: 150,
    minQuantity: 20,
    hasExpiration: true,
    expirationDate: '2027-12-31',
    createdAt: '2026-06-01T10:00:00Z'
  },
  {
    id: 'p-2',
    name: 'Shampoing Garnier Ultra Doux',
    description: "Shampoing nourrissant à l'huile d'avocat 400ml",
    barcode: '3600542124567',
    brand: 'Garnier',
    category: 'Soins Capillaires',
    purchasePrice: 280,
    priceDetail: 450,
    priceGros: 380,
    priceRevendeur: 340,
    quantity: 240,
    minQuantity: 30,
    hasExpiration: false,
    createdAt: '2026-06-02T11:00:00Z'
  },
  {
    id: 'p-3',
    name: 'Eau de Parfum Sauvage Dior',
    description: 'Parfum pour homme intense et boisé 100ml',
    barcode: '3348901250147',
    brand: 'Dior',
    category: 'Parfumerie',
    purchasePrice: 8200,
    priceDetail: 12500,
    priceGros: 11000,
    priceRevendeur: 10200,
    quantity: 45,
    minQuantity: 5,
    hasExpiration: false,
    createdAt: '2026-06-03T12:00:00Z'
  },
  {
    id: 'p-4',
    name: 'Rouge à Lèvres Dior Addict',
    description: 'Rouge à lèvres brillance et couleur intense',
    barcode: '3348901563214',
    brand: 'Dior',
    category: 'Maquillage',
    purchasePrice: 2200,
    priceDetail: 3500,
    priceGros: 3000,
    priceRevendeur: 2800,
    quantity: 80,
    minQuantity: 10,
    hasExpiration: false,
    createdAt: '2026-06-04T13:00:00Z'
  },
  {
    id: 'p-5',
    name: 'Gel Douche Nivea Soft',
    description: 'Gel douche hydratant pour toute la famille 500ml',
    barcode: '4005808812345',
    brand: 'Nivea',
    category: 'Hygiène Corporelle',
    purchasePrice: 190,
    priceDetail: 320,
    priceGros: 260,
    priceRevendeur: 230,
    quantity: 300,
    minQuantity: 40,
    hasExpiration: true,
    expirationDate: '2027-06-30',
    createdAt: '2026-06-05T14:00:00Z'
  },
  {
    id: 'p-6',
    name: 'Lait Corporel Nivea Nourrissant',
    description: 'Soin corps pour peaux très sèches 400ml',
    barcode: '4005808123456',
    brand: 'Nivea',
    category: 'Hygiène Corporelle',
    purchasePrice: 420,
    priceDetail: 650,
    priceGros: 550,
    priceRevendeur: 500,
    quantity: 180,
    minQuantity: 25,
    hasExpiration: true,
    expirationDate: '2027-09-30',
    createdAt: '2026-06-06T15:00:00Z'
  },
  {
    id: 'p-7',
    name: 'Sérum Hyalu B5 La Roche-Posay',
    description: 'Sérum anti-rides réparateur repulpant 30ml',
    barcode: '3337875583626',
    brand: 'La Roche-Posay',
    category: 'Soins Visage',
    purchasePrice: 2600,
    priceDetail: 3900,
    priceGros: 3400,
    priceRevendeur: 3100,
    quantity: 12,
    minQuantity: 15,
    hasExpiration: true,
    expirationDate: '2027-03-31',
    createdAt: '2026-06-07T16:00:00Z'
  }
]

export const INITIAL_SUPPLIERS: any[] = [
  {
    id: 's-1',
    name: 'DistriCosmétique Algérie',
    phone: '0550123456',
    address: 'Zone Industrielle Rouiba, Alger',
    createdAt: '2026-01-10T08:00:00Z'
  },
  {
    id: 's-2',
    name: 'Soprophar Spa',
    phone: '021456789',
    address: 'Chemin Hydra, Alger',
    createdAt: '2026-01-12T09:00:00Z'
  },
  {
    id: 's-3',
    name: 'Importations Luxe Beauté',
    phone: '0661987654',
    address: 'Oran Port, Oran',
    createdAt: '2026-02-15T10:00:00Z'
  }
]

export const INITIAL_CLIENTS: any[] = [
  {
    id: 'c-1',
    name: 'Supérette El Bahdja',
    phone: '0555123456',
    priceTier: 2,
    address: 'Bab El Oued, Alger',
    activity: 'Supérette / Alimentation générale',
    createdAt: '2026-03-01T08:00:00Z'
  },
  {
    id: 'c-2',
    name: 'Salon de Coiffure Prestige',
    phone: '0660456123',
    priceTier: 1,
    address: 'Sidi Yahia, Alger',
    activity: 'Salon Esthétique',
    createdAt: '2026-03-05T09:00:00Z'
  },
  {
    id: 'c-3',
    name: 'Grossiste Boumerdes Beauté',
    phone: '0770987654',
    priceTier: 3,
    address: 'Boumerdes Centre',
    activity: 'Grossiste Cosmétiques',
    createdAt: '2026-03-10T10:00:00Z'
  }
]

export const INITIAL_PURCHASES: any[] = [
  {
    id: 'pur-1',
    reference: 'ACH-2026-0001',
    supplierId: 's-1',
    supplierName: 'DistriCosmétique Algérie',
    total: 113000,
    paid: 113000,
    payments: [{ id: 'pay-p-1', amount: 113000, date: '2026-06-15T09:00:00Z' }],
    date: '2026-06-15',
    createdAt: '2026-06-15T09:00:00Z',
    lines: [
      { productId: 'p-1', productName: 'Crème Hydratante Avene', barcode: '3282779003541', quantity: 100, purchasePrice: 850, priceDetail: 1200, priceGros: 1050, priceRevendeur: 980, minQuantity: 20 },
      { productId: 'p-2', productName: 'Shampoing Garnier Ultra Doux', barcode: '3600542124567', quantity: 100, purchasePrice: 280, priceDetail: 450, priceGros: 380, priceRevendeur: 340, minQuantity: 30 }
    ]
  },
  {
    id: 'pur-2',
    reference: 'ACH-2026-0002',
    supplierId: 's-2',
    supplierName: 'Soprophar Spa',
    total: 80000,
    paid: 50000,
    payments: [{ id: 'pay-p-2', amount: 50000, date: '2026-06-20T10:00:00Z' }],
    date: '2026-06-20',
    createdAt: '2026-06-20T10:00:00Z',
    lines: [
      { productId: 'p-5', productName: 'Gel Douche Nivea Soft', barcode: '4005808812345', quantity: 200, purchasePrice: 190, priceDetail: 320, priceGros: 260, priceRevendeur: 230, minQuantity: 40 },
      { productId: 'p-6', productName: 'Lait Corporel Nivea Nourrissant', barcode: '4005808123456', quantity: 100, purchasePrice: 420, priceDetail: 650, priceGros: 550, priceRevendeur: 500, minQuantity: 25 }
    ]
  }
]

export const INITIAL_SALES: any[] = [
  {
    id: 'sal-1',
    reference: 'VEN-2026-0001',
    clientId: 'c-1',
    clientName: 'Supérette El Bahdja',
    priceTier: 2,
    subtotal: 39100,
    discount: 100,
    total: 39000,
    paid: 39000,
    payments: [{ id: 'pay-s-1', amount: 39000, date: '2026-06-25T14:00:00Z' }],
    date: '2026-06-25',
    createdAt: '2026-06-25T14:00:00Z',
    lines: [
      { productId: 'p-1', productName: 'Crème Hydratante Avene', barcode: '3282779003541', quantity: 30, unitPrice: 1050, priceTier: 2 },
      { productId: 'p-2', productName: 'Shampoing Garnier Ultra Doux', barcode: '3600542124567', quantity: 20, unitPrice: 380, priceTier: 2 }
    ]
  },
  {
    id: 'sal-2',
    reference: 'VEN-2026-0002',
    clientId: 'c-3',
    clientName: 'Grossiste Boumerdes Beauté',
    priceTier: 3,
    subtotal: 130000,
    discount: 0,
    total: 130000,
    paid: 90000,
    payments: [{ id: 'pay-s-2', amount: 90000, date: '2026-06-28T16:30:00Z' }],
    date: '2026-06-28',
    createdAt: '2026-06-28T16:30:00Z',
    lines: [
      { productId: 'p-3', productName: 'Eau de Parfum Sauvage Dior', barcode: '3348901250147', quantity: 10, unitPrice: 10200, priceTier: 3 },
      { productId: 'p-4', productName: 'Rouge à Lèvres Dior Addict', barcode: '3348901563214', quantity: 10, unitPrice: 2800, priceTier: 3 }
    ]
  }
]

export const INITIAL_ROLES: string[] = ['Vendeur', 'Livreur', 'Magasinier', 'Gérant']

export const INITIAL_WORKERS: any[] = [
  {
    id: 'w-1',
    fullName: 'Kamel Ouali',
    birthDate: '1992-05-14',
    idCard: '123456789012',
    phone: '0552147896',
    role: 'Vendeur',
    hasSalary: true,
    salaryType: 'monthly',
    salaryAmount: 45000,
    hasAccount: true,
    email: 'kamel@grossiste.com',
    username: 'kamel',
    password: 'kamel',
    permissions: {
      dashboard: { enabled: true, actions: ['view'] },
      pos: { enabled: true, actions: ['view', 'create'] },
      stock: { enabled: true, actions: ['view'] }
    },
    startDate: '2026-02-01',
    active: true,
    advances: [],
    absences: [],
    payments: [],
    createdAt: '2026-02-01T08:00:00Z'
  },
  {
    id: 'w-2',
    fullName: 'Amine Dahmane',
    birthDate: '1995-11-23',
    idCard: '987654321098',
    phone: '0663214587',
    role: 'Livreur',
    hasSalary: true,
    salaryType: 'daily',
    salaryAmount: 1800,
    hasAccount: false,
    email: '',
    username: '',
    password: '',
    permissions: {},
    startDate: '2026-03-01',
    active: true,
    advances: [],
    absences: [],
    payments: [],
    createdAt: '2026-03-01T09:00:00Z'
  }
]

export const INITIAL_EXPENSES: any[] = [
  {
    id: 'exp-1',
    name: 'Loyer Dépôt',
    description: 'Loyer mensuel du grand dépôt',
    amount: 35000,
    date: '2026-06-01',
    createdAt: '2026-06-01T10:00:00Z'
  },
  {
    id: 'exp-2',
    name: 'Facture Sonelgaz',
    description: 'Electricité et Gaz Trimestre',
    amount: 12400,
    date: '2026-06-10',
    createdAt: '2026-06-10T11:00:00Z'
  }
]

export const INITIAL_SETTINGS = {
  logo: '',
  name: 'GestiGros Cosmétiques',
  description: 'Grossiste et Distributeur de Produits Cosmétiques et Parfumerie',
  email: 'contact@gestigros.com',
  phone: '021 65 43 21 / 0550 12 34 56',
  address: '05 Rue des Grossistes, El Hamiz, Alger',
  nif: '001216099042531',
  nis: '199016090032412',
  article: '16234567890',
  rc: '16/00-0987654B26',
  currency: 'DA',
}

export const DEMO_ADMIN: any = {
  id: 'user-demo-admin',
  fullName: 'Administrateur Démo',
  username: 'admin',
  email: 'admin@demo.com',
  password: 'admin',
  role: 'Administrateur',
  permissions: 'ALL',
  isDemo: true,
}

export const __statusOf = () => ({})
