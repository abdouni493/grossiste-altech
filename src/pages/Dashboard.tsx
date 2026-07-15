import { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import {
  TrendingUp,
  Boxes,
  ShoppingCart,
  Users,
  Wallet,
  Coins,
  AlertTriangle,
  HardHat,
  CalendarClock,
  CalendarX,
} from 'lucide-react'
import { StatCard } from '@/components/ui/StatCard'
import { PageHeader } from '@/components/ui/Misc'
import { Badge } from '@/components/ui/Badge'
import { useTranslation } from '@/i18n/useTranslation'
import { useProductStore } from '@/store/useProductStore'
import { useSalesStore } from '@/store/useSalesStore'
import { usePurchaseStore } from '@/store/usePurchaseStore'
import { useExpenseStore } from '@/store/useExpenseStore'
import { useClientStore } from '@/store/useClientStore'
import { useSupplierStore } from '@/store/useSupplierStore'
import { useWorkerStore } from '@/store/useWorkerStore'
import {
  dashboardStats,
  last12Months,
  topProducts,
  clientStats,
  supplierStats,
} from '@/utils/calculations'
import { formatMoney, formatNumber, expiryInfo, type ExpiryInfo } from '@/utils/helpers'
import type { Product } from '@/types'
import { fadeUp, staggerContainer } from '@/utils/animations'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

const PIE_COLORS = ['#071B34', '#123E73', '#245C97', '#3B82F6', '#22C55E']

const Panel = ({ title, icon, children, className = '' }: { title: string; icon?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <motion.div variants={fadeUp} className={`card-wood rounded-2xl p-5 ${className}`}>
    <div className="mb-4 flex items-center gap-2">
      {icon}
      <h3 className="text-display text-lg font-bold text-wood-dark">{title}</h3>
    </div>
    {children}
  </motion.div>
)

export const Dashboard = () => {
  const { t } = useTranslation()
  const products = useProductStore((s) => s.products)
  const sales = useSalesStore((s) => s.sales)
  const purchases = usePurchaseStore((s) => s.purchases)
  const expenses = useExpenseStore((s) => s.expenses)
  const clients = useClientStore((s) => s.clients)
  const suppliers = useSupplierStore((s) => s.suppliers)
  const workers = useWorkerStore((s) => s.workers)

  const stats = useMemo(
    () => dashboardStats(sales, purchases, expenses, products, workers),
    [sales, purchases, expenses, products, workers],
  )
  const monthly = useMemo(() => last12Months(sales, purchases, expenses), [sales, purchases, expenses])
  const top5 = useMemo(() => topProducts(sales, 5), [sales])

  const clientDebts = useMemo(
    () =>
      clients
        .map((c) => ({ ...c, ...clientStats(c.id, sales) }))
        .filter((c) => c.totalDebt > 0)
        .sort((a, b) => b.totalDebt - a.totalDebt)
        .slice(0, 5),
    [clients, sales],
  )

  const supplierDebts = useMemo(
    () =>
      suppliers
        .map((s) => ({ ...s, ...supplierStats(s.id, purchases) }))
        .filter((s) => s.totalDebt > 0)
        .sort((a, b) => b.totalDebt - a.totalDebt),
    [suppliers, purchases],
  )

  const lowStock = useMemo(() => products.filter((p) => p.quantity <= p.minQuantity), [products])

  const expiryAlerts = useMemo(() => {
    const rows: { product: Product; info: ExpiryInfo }[] = []
    for (const p of products) {
      if (!p.hasExpiration || !p.expirationDate) continue
      const info = expiryInfo(p.expirationDate)
      if (info && info.status !== 'ok') rows.push({ product: p, info })
    }
    rows.sort((a, b) => a.info.days - b.info.days)
    return {
      expired: rows.filter((r) => r.info.status === 'expired'),
      soon: rows.filter((r) => r.info.status === 'soon'),
    }
  }, [products])
  const recentSales = useMemo(() => [...sales].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 5), [sales])
  const recentPurchases = useMemo(() => [...purchases].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 5), [purchases])
  const recentExpenses = useMemo(() => [...expenses].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 4), [expenses])

  const activeWorkers = workers.filter((w) => w.active).length
  const salaryDue = workers.filter((w) => w.hasSalary && w.active).reduce((s, w) => s + (w.salaryType === 'monthly' ? w.salaryAmount : w.salaryAmount * 26), 0)

  const kpis = [
    { icon: <TrendingUp size={22} />, label: t('revenueMonth'), value: stats.revenueMonth, suffix: 'DA', decimals: true, accent: 'from-green-600 to-green-750', hint: <span className="text-green-600">{t('today')}: {formatMoney(stats.revenueToday)}</span> },
    { icon: <Boxes size={22} />, label: t('productsInStock'), value: stats.productsInStock, accent: 'from-blue-600 to-blue-750', hint: <span className="text-red-500 font-semibold">{stats.stockAlertCount} {t('stockAlerts')}</span> },
    { icon: <ShoppingCart size={22} />, label: t('purchasesMonth'), value: stats.purchasesMonth, suffix: 'DA', decimals: true, accent: 'from-blue-700 to-blue-800' },
    { icon: <Users size={22} />, label: t('activeClients'), value: clients.length, accent: 'from-indigo-600 to-indigo-750' },
    { icon: <Wallet size={22} />, label: t('expensesMonth'), value: stats.expensesMonth, suffix: 'DA', decimals: true, accent: 'from-red-600 to-red-750' },
    { icon: <Coins size={22} />, label: t('netProfit'), value: stats.netProfit, suffix: 'DA', decimals: true, accent: 'from-amber-500 to-amber-650' },
  ]

  return (
    <motion.div variants={staggerContainer} initial="initial" animate="animate">
      <PageHeader title={t('dashboard')} subtitle={format(new Date(), 'EEEE dd MMMM yyyy', { locale: fr })} />

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k, i) => (
          <StatCard key={k.label} index={i} {...k} />
        ))}
      </div>

      {/* Expiration alerts */}
      {(expiryAlerts.expired.length > 0 || expiryAlerts.soon.length > 0) && (
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Panel title={t('expiredProducts')} icon={<CalendarX size={18} className="text-red-500" />}>
            {expiryAlerts.expired.length === 0 ? (
              <p className="py-6 text-center text-sm text-wood-medium">{t('noData')}</p>
            ) : (
              <div className="space-y-2">
                {expiryAlerts.expired.slice(0, 6).map(({ product, info }) => (
                  <div key={product.id} className="flex items-center justify-between gap-2 rounded-xl bg-red-500/5 px-3 py-2 border border-red-500/10">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-wood-dark">{product.name}</p>
                      <p className="text-[11px] text-wood-medium/60">{product.brand}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                      <CalendarX size={12} />
                      {info.days === 0 ? t('expiresToday') : t('expiredSinceDays').replace('{n}', String(Math.abs(info.days)))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title={t('expiringSoonProducts')} icon={<CalendarClock size={18} className="text-amber-500" />}>
            {expiryAlerts.soon.length === 0 ? (
              <p className="py-6 text-center text-sm text-wood-medium">{t('noData')}</p>
            ) : (
              <div className="space-y-2">
                {expiryAlerts.soon.slice(0, 6).map(({ product, info }) => (
                  <div key={product.id} className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/5 px-3 py-2 border border-amber-500/10">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-wood-dark">{product.name}</p>
                      <p className="text-[11px] text-wood-medium/60">{format(new Date(product.expirationDate!), 'dd/MM/yyyy')}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                      <CalendarClock size={12} />
                      {info.days === 0 ? t('expiresToday') : t('expiresInDays').replace('{n}', String(info.days))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* Charts */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title={t('salesEvolution')} icon={<TrendingUp size={18} className="text-blue-500" />}>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#C7CCD540" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#123E73' }} />
              <YAxis tick={{ fontSize: 11, fill: '#123E73' }} tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip formatter={(v: number) => formatMoney(v)} contentStyle={{ borderRadius: 12, border: '1px solid rgba(199,204,213,0.4)', boxShadow: '0 4px 20px rgba(7, 27, 52, 0.08)' }} />
              <Line type="monotone" dataKey="sales" name={t('sales')} stroke="#3B82F6" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title={t('comparison')} icon={<TrendingUp size={18} className="text-wood-warm" />}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#C7CCD540" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#123E73' }} />
              <YAxis tick={{ fontSize: 11, fill: '#123E73' }} tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip formatter={(v: number) => formatMoney(v)} contentStyle={{ borderRadius: 12, border: '1px solid rgba(199,204,213,0.4)', boxShadow: '0 4px 20px rgba(7, 27, 52, 0.08)' }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="sales" name={t('sales')} fill="#123E73" radius={[4, 4, 0, 0]} />
              <Bar dataKey="purchases" name={t('purchase')} fill="#245C97" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" name={t('expenses')} fill="#3B82F6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      {/* Debts & alerts */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title={t('stockAlerts')} icon={<AlertTriangle size={18} className="text-red-500" />}>
          {lowStock.length === 0 ? (
            <p className="py-6 text-center text-sm text-wood-medium">{t('noData')}</p>
          ) : (
            <div className="space-y-2">
              {lowStock.slice(0, 6).map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl bg-red-50/50 border border-red-100/50 px-3 py-2">
                  <span className="truncate text-sm font-semibold text-wood-dark">{p.name}</span>
                  <Badge tone="unpaid">{p.quantity} / {p.minQuantity}</Badge>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title={t('clientDebts')} icon={<Users size={18} className="text-wood-warm" />}>
          {clientDebts.length === 0 ? (
            <p className="py-6 text-center text-sm text-wood-medium">{t('noData')}</p>
          ) : (
            <div className="space-y-2">
              {clientDebts.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
                  <span className="truncate text-sm font-semibold text-wood-dark">{c.name}</span>
                  <span className="text-mono text-sm font-bold text-red-650">{formatMoney(c.totalDebt)}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title={t('supplierDebts')} icon={<ShoppingCart size={18} className="text-wood-medium" />}>
          {supplierDebts.length === 0 ? (
            <p className="py-6 text-center text-sm text-wood-medium">{t('noData')}</p>
          ) : (
            <div className="space-y-2">
              {supplierDebts.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
                  <span className="truncate text-sm font-semibold text-wood-dark">{s.name}</span>
                  <span className="text-mono text-sm font-bold text-red-650">{formatMoney(s.totalDebt)}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Recent activity + top products */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title={t('recentSales')}>
          <div className="space-y-2">
            {recentSales.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-wood-dark">{s.clientName}</p>
                  <p className="text-[11px] text-wood-medium/60">{format(new Date(s.date), 'dd/MM/yyyy')}</p>
                </div>
                <span className="text-mono text-sm font-bold text-green-600">{formatMoney(s.total)}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title={t('recentPurchases')}>
          <div className="space-y-2">
            {recentPurchases.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-wood-dark">{p.supplierName}</p>
                  <p className="text-[11px] text-wood-medium/60">{format(new Date(p.date), 'dd/MM/yyyy')}</p>
                </div>
                <span className="text-mono text-sm font-bold text-blue-600">{formatMoney(p.total)}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title={t('recentExpenses')}>
          <div className="space-y-2">
            {recentExpenses.map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-wood-dark">{e.name}</p>
                  <p className="text-[11px] text-wood-medium/60">{format(new Date(e.date), 'dd/MM/yyyy')}</p>
                </div>
                <span className="text-mono text-sm font-bold text-red-600">{formatMoney(e.amount)}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Employees + top products donut */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title={t('workers')} icon={<HardHat size={18} className="text-blue-500" />} className="lg:col-span-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-green-50 border border-green-200/50 p-3 text-center">
              <p className="text-mono text-2xl font-bold text-green-700">{activeWorkers}</p>
              <p className="text-xs font-semibold text-wood-medium/70">{t('activeWorkers')}</p>
            </div>
            <div className="rounded-xl bg-red-50 border border-red-200/50 p-3 text-center">
              <p className="text-mono text-2xl font-bold text-red-700">{workers.length - activeWorkers}</p>
              <p className="text-xs font-semibold text-wood-medium/70">{t('inactive')}</p>
            </div>
            <div className="col-span-2 rounded-xl bg-amber-50 border border-amber-200/50 p-3 text-center">
              <p className="text-mono text-xl font-bold text-amber-800">{formatMoney(salaryDue)}</p>
              <p className="text-xs font-semibold text-wood-medium/70">{t('salariesToPay')}</p>
            </div>
          </div>
        </Panel>

        <Panel title={t('topProducts')} icon={<Boxes size={18} className="text-wood-warm" />} className="lg:col-span-2">
          {top5.length === 0 ? (
            <p className="py-6 text-center text-sm text-wood-medium">{t('noData')}</p>
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <ResponsiveContainer width="100%" height={200} className="max-w-[240px]">
                <PieChart>
                  <Pie data={top5} dataKey="quantity" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={80} paddingAngle={3}>
                    {top5.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatNumber(v)} contentStyle={{ borderRadius: 12, border: '1px solid rgba(199,204,213,0.4)', boxShadow: '0 4px 20px rgba(7, 27, 52, 0.08)' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2 self-stretch">
                {top5.map((p, i) => (
                  <div key={p.productId} className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="flex-1 truncate text-sm text-wood-dark font-medium">{p.name}</span>
                    <span className="text-mono text-sm font-bold text-wood-medium">{p.quantity}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>
      </div>
    </motion.div>
  )
}
