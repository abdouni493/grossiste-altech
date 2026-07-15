import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useReactToPrint } from 'react-to-print'
import { format, startOfMonth } from 'date-fns'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { BarChart3, Printer, Loader2, TrendingUp, TrendingDown, ShoppingCart, Wallet, HardHat, Boxes, Users, Tags, Landmark, Percent, Layers, Coins, FileText } from 'lucide-react'
import { PageHeader } from '@/components/ui/Misc'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { TierBadge } from '@/components/shared/TierUI'
import { useSalesStore } from '@/store/useSalesStore'
import { usePurchaseStore } from '@/store/usePurchaseStore'
import { useExpenseStore } from '@/store/useExpenseStore'
import { useWorkerStore } from '@/store/useWorkerStore'
import { useProductStore } from '@/store/useProductStore'
import { useClientStore } from '@/store/useClientStore'
import { useSupplierStore } from '@/store/useSupplierStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useCaisseStore } from '@/store/useCaisseStore'
import { useBonCommandeStore } from '@/store/useBonCommandeStore'
import { useTranslation } from '@/i18n/useTranslation'
import { formatMoney, TIER_KEYS } from '@/utils/helpers'
import {
  sumSales,
  sumPurchases,
  sumExpenses,
  sumSalaries,
  topProducts,
  topClients,
  clientStats,
  supplierStats,
  remaining,
  caissePeriodStats,
  categoryBreakdown,
  periodSoldProducts,
  productSalesAnalysis,
  tierBreakdown,
} from '@/utils/calculations'
import type { PriceTier } from '@/types'

const CAT_COLORS = ['#071B34', '#123E73', '#245C97', '#3B82F6', '#22C55E', '#10B981', '#F59E0B', '#64748B', '#94A3B8']

const SummaryCard = ({ label, value, color, icon }: { label: string; value: number; color: string; icon: React.ReactNode }) => (
  <div className="card-wood rounded-2xl p-4">
    <div className="flex items-center justify-between">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${color}`}>{icon}</div>
    </div>
    <p className="mt-3 text-xs font-semibold text-wood-medium/80">{label}</p>
    <p className="text-mono text-xl font-bold text-wood-dark">{formatMoney(value)}</p>
  </div>
)

export const ReportsPage = () => {
  const { t } = useTranslation()
  const sales = useSalesStore((s) => s.sales)
  const purchases = usePurchaseStore((s) => s.purchases)
  const expenses = useExpenseStore((s) => s.expenses)
  const workers = useWorkerStore((s) => s.workers)
  const products = useProductStore((s) => s.products)
  const clients = useClientStore((s) => s.clients)
  const suppliers = useSupplierStore((s) => s.suppliers)
  const settings = useSettingsStore((s) => s.settings)
  const transactions = useCaisseStore((s) => s.transactions)
  const bonCommandes = useBonCommandeStore((s) => s.bonCommandes)

  const [from, setFrom] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'))
  const [to, setTo] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [loading, setLoading] = useState(false)
  const [report, setReport] = useState<ReturnType<typeof buildReport> | null>(null)
  const printRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({ content: () => printRef.current })

  function buildReport() {
    const start = new Date(from)
    const end = new Date(to + 'T23:59:59')
    const inRange = (d: string) => new Date(d) >= start && new Date(d) <= end

    const periodSales = sales.filter((s) => inRange(s.date))
    const periodPurchases = purchases.filter((p) => inRange(p.date))
    const periodExpenses = expenses.filter((e) => inRange(e.date))

    const totalSales = sumSales(sales, start, end)
    const totalPurchases = sumPurchases(purchases, start, end)
    const totalExpenses = sumExpenses(expenses, start, end)
    const totalSalaries = sumSalaries(workers, start, end)

    // Product margin / velocity analysis over the period
    const soldProducts = periodSoldProducts(sales, products, start, end)
    const grossMargin = soldProducts.reduce((s, r) => s + r.gain, 0)
    const cogs = soldProducts.reduce((s, r) => s + r.cost, 0)
    const unitsSold = soldProducts.reduce((s, r) => s + r.quantity, 0)
    const velocity = productSalesAnalysis(sales, products, start, end)
    const bestSellers = velocity.filter((r) => r.quantity > 0).slice(0, 8)
    const slowMovers = [...velocity].sort((a, b) => a.quantity - b.quantity).slice(0, 8)
    const cats = categoryBreakdown(sales, purchases, products, start, end)
    const caisse = caissePeriodStats(transactions, sales, purchases, expenses, workers, start, end)
    const marginPct = totalSales > 0 ? (grossMargin / totalSales) * 100 : 0

    // Wholesale — sales split by price tier
    const tiers = tierBreakdown(sales, products, start, end)
    const tiersRevenue = tiers.reduce((s, x) => s + x.revenue, 0)

    // Encaissements — every payment received within the period across all sales
    const versements = sales
      .flatMap((s) => s.payments.filter((p) => inRange(p.date)).map((p) => ({ date: p.date, clientName: s.clientName, saleRef: s.reference, amount: p.amount, note: p.note })))
      .sort((a, b) => +new Date(b.date) - +new Date(a.date))
    const totalCollected = versements.reduce((s, v) => s + v.amount, 0)
    const totalBilled = totalSales
    const collectionRate = totalBilled > 0 ? (totalCollected / totalBilled) * 100 : 0

    // Bons de commande stats in range
    const periodBons = bonCommandes.filter((b) => inRange(b.date))
    const bcStat = (status: 'pending' | 'delivered' | 'cancelled') => {
      const list = periodBons.filter((b) => b.status === status)
      return { count: list.length, amount: list.reduce((s, b) => s + b.total, 0) }
    }
    const bcStats = {
      pending: bcStat('pending'),
      delivered: bcStat('delivered'),
      cancelled: bcStat('cancelled'),
      total: periodBons.length,
      conversionRate: periodBons.length > 0 ? (bcStat('delivered').count / periodBons.length) * 100 : 0,
    }

    // Receivables aging — ALL outstanding client debts by sale age
    const now = Date.now()
    const aging = { b0_30: 0, b31_60: 0, b60p: 0 }
    sales.forEach((s) => {
      const due = Math.max(0, s.total - s.paid)
      if (due <= 0) return
      const ageDays = Math.floor((now - new Date(s.date).getTime()) / 86_400_000)
      if (ageDays <= 30) aging.b0_30 += due
      else if (ageDays <= 60) aging.b31_60 += due
      else aging.b60p += due
    })
    const agingTotal = aging.b0_30 + aging.b31_60 + aging.b60p

    return {
      tiers,
      tiersRevenue,
      versements,
      totalCollected,
      totalBilled,
      collectionRate,
      bcStats,
      aging,
      agingTotal,
      start,
      end,
      totalSales,
      totalPurchases,
      totalExpenses,
      totalSalaries,
      netProfit: totalSales - totalPurchases - totalExpenses - totalSalaries,
      periodSales,
      periodPurchases,
      periodExpenses,
      topProducts: topProducts(periodSales, 10),
      topClients: topClients(periodSales, 10),
      soldProducts,
      grossMargin,
      cogs,
      unitsSold,
      marginPct,
      bestSellers,
      slowMovers,
      cats,
      caisse,
      clientDebts: clients.map((c) => ({ ...c, ...clientStats(c.id, sales) })).filter((c) => c.totalDebt > 0),
      supplierDebts: suppliers.map((s) => ({ ...s, ...supplierStats(s.id, purchases) })).filter((s) => s.totalDebt > 0),
      lowStock: products.filter((p) => p.quantity <= p.minQuantity),
      salaryPayments: workers.flatMap((w) => w.payments.filter((p) => inRange(p.date)).map((p) => ({ ...p, worker: w.fullName }))),
    }
  }

  const generate = () => {
    setLoading(true)
    setReport(null)
    setTimeout(() => {
      setReport(buildReport())
      setLoading(false)
    }, 700)
  }

  return (
    <div>
      <PageHeader
        title={t('reports')}
        actions={report && <Button variant="gold" onClick={handlePrint}><Printer size={16} />{t('printReport')}</Button>}
      />

      <div className="card-wood mb-5 flex flex-wrap items-end gap-3 rounded-2xl p-4">
        <div>
          <label className="label-wood">{t('from')}</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input-wood" />
        </div>
        <div>
          <label className="label-wood">{t('to')}</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input-wood" />
        </div>
        <Button onClick={generate}><BarChart3 size={16} />{t('generateReport')}</Button>
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center gap-3 py-20">
            <Loader2 className="animate-spin text-wood-medium" size={40} />
            <p className="text-sm text-wood-medium font-semibold">{t('loading')}</p>
          </motion.div>
        ) : report ? (
          <motion.div key="report" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} ref={printRef} className="print-area space-y-6">
            {/* Print header */}
            <div className="hidden print:block">
              <h1 className="text-display text-2xl font-bold text-wood-dark">{settings.name}</h1>
              <p className="text-sm text-wood-medium">{t('reports')} — {format(report.start, 'dd/MM/yyyy')} → {format(report.end, 'dd/MM/yyyy')}</p>
            </div>

            {/* Financial summary */}
            <section>
              <h2 className="mb-3 text-display text-xl font-bold text-wood-dark">{t('financialSummary')}</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <SummaryCard label={t('totalSales')} value={report.totalSales} color="bg-green-600 shadow-sm" icon={<TrendingUp size={18} />} />
                <SummaryCard label={t('totalPurchasesReport')} value={report.totalPurchases} color="bg-blue-600 shadow-sm" icon={<ShoppingCart size={18} />} />
                <SummaryCard label={t('totalExpenses')} value={report.totalExpenses} color="bg-red-650 shadow-sm" icon={<Wallet size={18} />} />
                <SummaryCard label={t('totalSalaries')} value={report.totalSalaries} color="bg-amber-500 shadow-sm" icon={<HardHat size={18} />} />
                <SummaryCard label={t('grossMargin')} value={report.grossMargin} color="bg-gradient-to-br from-indigo-500 to-indigo-650 shadow-sm" icon={<Percent size={18} />} />
                <div className="card-wood rounded-2xl bg-wood-btn p-4 text-white shadow-sm">
                  <p className="text-xs opacity-90 font-semibold">{t('netProfit')}</p>
                  <p className="text-mono mt-2 text-xl font-bold">{formatMoney(report.netProfit)}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="card-wood rounded-xl p-3"><p className="text-[11px] font-semibold text-wood-medium/70">{t('unitsSold')}</p><p className="text-mono text-lg font-bold text-wood-dark">{report.unitsSold}</p></div>
                <div className="card-wood rounded-xl p-3"><p className="text-[11px] font-semibold text-wood-medium/70">{t('cogs')}</p><p className="text-mono text-lg font-bold text-wood-dark">{formatMoney(report.cogs)}</p></div>
                <div className="card-wood rounded-xl p-3"><p className="text-[11px] font-semibold text-wood-medium/70">{t('marginRate')}</p><p className="text-mono text-lg font-bold text-green-700">{report.marginPct.toFixed(1)} %</p></div>
                <div className="card-wood rounded-xl p-3"><p className="text-[11px] font-semibold text-wood-medium/70">{t('avgBasket')}</p><p className="text-mono text-lg font-bold text-wood-dark">{formatMoney(report.periodSales.length ? report.totalSales / report.periodSales.length : 0)}</p></div>
              </div>
            </section>

            {/* Caisse / treasury summary */}
            <section className="card-wood rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><Landmark size={18} className="text-wood-warm" />{t('caisse')} — {t('financialSummary')}</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { l: t('cashIn'), v: report.caisse.cashIn, c: 'text-green-600' },
                  { l: t('cashOut'), v: report.caisse.cashOut, c: 'text-red-650' },
                  { l: t('netFlow'), v: report.caisse.netFlow, c: report.caisse.netFlow >= 0 ? 'text-green-600' : 'text-red-650' },
                  { l: `${t('collected')} ${t('sales')}`, v: report.caisse.salesCollected, c: 'text-wood-dark' },
                  { l: `${t('paid')} ${t('purchase')}`, v: report.caisse.purchasesPaid, c: 'text-wood-dark' },
                  { l: t('salariesPaid'), v: report.caisse.salaries, c: 'text-wood-dark' },
                ].map((x) => (
                  <div key={x.l} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <p className="truncate text-[11px] font-semibold text-wood-medium/70">{x.l}</p>
                    <p className={`text-mono text-base font-bold ${x.c}`}>{formatMoney(x.v)}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Ventes par palier */}
            <section className="card-wood break-inside-avoid rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><Layers size={18} className="text-wood-warm" />{t('salesByTier')}</h2>
              <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {report.tiers.map((x) => (
                  <div key={x.tier} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <div className="mb-1"><TierBadge tier={x.tier as PriceTier} /></div>
                    <p className="text-mono text-lg font-bold text-wood-dark">{formatMoney(x.revenue)}</p>
                    <p className="text-[11px] text-wood-medium/70 font-semibold">{t('margin')}: <span className="text-green-700 font-bold">{formatMoney(x.gain)}</span> · {report.tiersRevenue > 0 ? ((x.revenue / report.tiersRevenue) * 100).toFixed(1) : '0'} %</p>
                  </div>
                ))}
              </div>
              <ReportTable
                head={[t('priceTier'), t('salesCount'), t('qtySold'), t('turnover'), t('margin'), t('share')]}
                rows={report.tiers.map((x) => [t(TIER_KEYS[x.tier as PriceTier]), `${x.salesCount}`, `${x.qty}`, formatMoney(x.revenue), formatMoney(x.gain), `${report.tiersRevenue > 0 ? ((x.revenue / report.tiersRevenue) * 100).toFixed(1) : '0'} %`])}
              />
            </section>

            {/* Encaissements (versements) */}
            <section className="card-wood break-inside-avoid rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><Coins size={18} className="text-amber-500" />{t('collections')}</h2>
              <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3"><p className="text-[11px] font-semibold text-wood-medium/70">{t('billed')}</p><p className="text-mono text-lg font-bold text-wood-dark">{formatMoney(report.totalBilled)}</p></div>
                <div className="rounded-xl bg-green-50 border border-green-200/50 p-3"><p className="text-[11px] font-semibold text-wood-medium/70">{t('collected')}</p><p className="text-mono text-lg font-bold text-green-700">{formatMoney(report.totalCollected)}</p></div>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3"><p className="text-[11px] font-semibold text-wood-medium/70">{t('collectionRate')}</p><p className="text-mono text-lg font-bold text-wood-dark">{report.collectionRate.toFixed(1)} %</p></div>
              </div>
              <ReportTable
                head={[t('date'), t('client'), t('reference'), t('amount')]}
                rows={report.versements.map((v) => [format(new Date(v.date), 'dd/MM/yyyy'), v.clientName, v.saleRef, formatMoney(v.amount)])}
              />
            </section>

            {/* Bons de commande */}
            <section className="card-wood break-inside-avoid rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><FileText size={18} className="text-wood-warm" />{t('bonCommande')}</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-amber-50 border border-amber-200/50 p-3"><p className="text-[11px] font-semibold text-wood-medium/70">{t('statusPending')}</p><p className="text-mono text-lg font-bold text-wood-dark">{report.bcStats.pending.count}</p><p className="text-[11px] font-semibold text-wood-medium/70">{formatMoney(report.bcStats.pending.amount)}</p></div>
                <div className="rounded-xl bg-green-50 border border-green-200/50 p-3"><p className="text-[11px] font-semibold text-wood-medium/70">{t('statusDelivered')}</p><p className="text-mono text-lg font-bold text-green-700">{report.bcStats.delivered.count}</p><p className="text-[11px] font-semibold text-wood-medium/70">{formatMoney(report.bcStats.delivered.amount)}</p></div>
                <div className="rounded-xl bg-red-50 border border-red-200/50 p-3"><p className="text-[11px] font-semibold text-wood-medium/70">{t('statusCancelled')}</p><p className="text-mono text-lg font-bold text-red-650">{report.bcStats.cancelled.count}</p><p className="text-[11px] font-semibold text-wood-medium/70">{formatMoney(report.bcStats.cancelled.amount)}</p></div>
                <div className="rounded-xl bg-wood-btn p-3 text-white shadow-sm"><p className="text-[11px] opacity-90 font-semibold">{t('conversionRate')}</p><p className="text-mono text-lg font-bold">{report.bcStats.conversionRate.toFixed(1)} %</p></div>
              </div>
            </section>

            {/* Créances clients — aging */}
            <section className="card-wood break-inside-avoid rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><Users size={18} className="text-red-500" />{t('receivablesAging')}</h2>
              <ReportTable
                head={[t('bucket0_30'), t('bucket31_60'), t('bucket60p'), t('totalDebt')]}
                rows={[[formatMoney(report.aging.b0_30), formatMoney(report.aging.b31_60), formatMoney(report.aging.b60p), formatMoney(report.agingTotal)]]}
              />
            </section>

            {/* Product sales analysis — fast & slow movers */}
            <section className="card-wood rounded-2xl p-5">
              <h2 className="mb-4 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><BarChart3 size={18} className="text-wood-warm" />{t('salesAnalysis')}</h2>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-green-700"><TrendingUp size={16} />{t('bestSellers')}</h3>
                  {report.bestSellers.length > 0 && (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={report.bestSellers} layout="vertical" margin={{ left: 8, right: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#C7CCD540" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 10, fill: '#123E73' }} />
                        <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 9, fill: '#123E73' }} />
                        <Tooltip formatter={(v: number) => `${v}`} contentStyle={{ borderRadius: 12, border: '1px solid rgba(199,204,213,0.4)', boxShadow: '0 4px 20px rgba(7, 27, 52, 0.08)' }} />
                        <Bar dataKey="quantity" name={t('qtySold')} fill="#123E73" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                  <ReportTable
                    head={[t('productName'), t('qtySold'), t('sales'), t('margin')]}
                    rows={report.bestSellers.map((p) => [p.name, `${p.quantity}`, formatMoney(p.revenue), formatMoney(p.gain)])}
                  />
                </div>
                <div>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-red-650"><TrendingDown size={16} />{t('slowMovers')}</h3>
                  <ReportTable
                    head={[t('productName'), t('category'), t('qtySold'), t('sales')]}
                    rows={report.slowMovers.map((p) => [p.name, p.category, `${p.quantity}`, formatMoney(p.revenue)])}
                  />
                  <p className="mt-2 text-xs text-wood-medium/60 font-semibold">{t('slowMoversHint')}</p>
                </div>
              </div>
            </section>

            {/* Category analysis */}
            <section className="card-wood rounded-2xl p-5">
              <h2 className="mb-4 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><Tags size={18} className="text-wood-warm" />{t('categoryAnalysis')}</h2>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {report.cats.length > 0 && (
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie data={report.cats} dataKey="salesRevenue" nameKey="category" cx="50%" cy="50%" outerRadius={90} label={(e) => e.category}>
                        {report.cats.map((_, i) => (
                          <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => formatMoney(v)} contentStyle={{ borderRadius: 12, border: '1px solid rgba(199,204,213,0.4)', boxShadow: '0 4px 20px rgba(7, 27, 52, 0.08)' }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
                <ReportTable
                  head={[t('category'), t('sales'), t('purchase'), t('netProfit')]}
                  rows={report.cats.map((c) => [c.category, formatMoney(c.salesRevenue), formatMoney(c.purchasesCost), formatMoney(c.gain)])}
                />
              </div>
            </section>

            {/* Sales detail */}
            <section className="card-wood rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><TrendingUp size={18} className="text-green-600" />{t('salesDetailed')}</h2>
              {report.topProducts.length > 0 && (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={report.topProducts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#C7CCD540" />
                    <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#123E73' }} interval={0} angle={-15} textAnchor="end" height={60} />
                    <YAxis tick={{ fontSize: 11, fill: '#123E73' }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(199,204,213,0.4)', boxShadow: '0 4px 20px rgba(7, 27, 52, 0.08)' }} />
                    <Bar dataKey="quantity" name={t('quantity')} fill="#245C97" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
              <ReportTable
                head={[t('reference'), t('client'), t('date'), t('total'), t('status')]}
                rows={report.periodSales.map((s) => [s.reference, s.clientName, format(new Date(s.date), 'dd/MM/yyyy'), formatMoney(s.total), s.paid >= s.total ? t('statusPaid') : t('inDebt')])}
              />
            </section>

            {/* Top clients */}
            <section className="card-wood rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><Users size={18} className="text-wood-warm" />{t('topClients')}</h2>
              <ReportTable head={['#', t('client'), t('amount')]} rows={report.topClients.map((c, i) => [`${i + 1}`, c.name, formatMoney(c.amount)])} />
            </section>

            {/* Purchases detail */}
            <section className="card-wood rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><ShoppingCart size={18} className="text-wood-medium" />{t('purchasesDetailed')}</h2>
              <ReportTable
                head={[t('reference'), t('supplier'), t('date'), t('total'), t('paid'), t('remaining')]}
                rows={report.periodPurchases.map((p) => [p.reference, p.supplierName, format(new Date(p.date), 'dd/MM/yyyy'), formatMoney(p.total), formatMoney(p.paid), formatMoney(remaining(p.total, p.paid))])}
              />
            </section>

            {/* Debts */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="card-wood rounded-2xl p-5">
                <h2 className="mb-3 text-display text-lg font-bold text-wood-dark">{t('clientDebts')}</h2>
                <ReportTable head={[t('client'), t('totalDebt')]} rows={report.clientDebts.map((c) => [c.name, formatMoney(c.totalDebt)])} />
              </section>
              <section className="card-wood rounded-2xl p-5">
                <h2 className="mb-3 text-display text-lg font-bold text-wood-dark">{t('supplierDebts')}</h2>
                <ReportTable head={[t('supplier'), t('totalDebt')]} rows={report.supplierDebts.map((s) => [s.name, formatMoney(s.totalDebt)])} />
              </section>
            </div>

            {/* Expenses + salaries */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="card-wood rounded-2xl p-5">
                <h2 className="mb-3 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><Wallet size={18} className="text-red-500" />{t('expenses')}</h2>
                <ReportTable head={[t('name'), t('date'), t('amount')]} rows={report.periodExpenses.map((e) => [e.name, format(new Date(e.date), 'dd/MM/yyyy'), formatMoney(e.amount)])} />
              </section>
              <section className="card-wood rounded-2xl p-5">
                <h2 className="mb-3 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><HardHat size={18} className="text-blue-500" />{t('totalSalaries')}</h2>
                <ReportTable head={[t('workers'), t('period'), t('amount')]} rows={report.salaryPayments.map((p) => [p.worker, p.period, formatMoney(p.amount)])} />
              </section>
            </div>

            {/* Stock */}
            <section className="card-wood rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-display text-lg font-bold text-wood-dark"><Boxes size={18} className="text-wood-warm" />{t('stockReport')} — {t('stockAlerts')}</h2>
              {report.lowStock.length === 0 ? (
                <div className="py-4 text-center"><Badge tone="paid">{t('inStock')}</Badge></div>
              ) : (
                <ReportTable head={[t('productName'), t('quantity'), t('minQuantity')]} rows={report.lowStock.map((p) => [p.name, `${p.quantity}`, `${p.minQuantity}`])} />
              )}
            </section>
          </motion.div>
        ) : (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card-wood flex flex-col items-center gap-3 rounded-2xl py-20 text-center border border-slate-100">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-50 border border-slate-100 text-wood-light"><BarChart3 size={40} /></div>
            <p className="text-sm text-wood-medium/80 font-bold">{t('selectPeriod')}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const ReportTable = ({ head, rows }: { head: string[]; rows: string[][] }) => {
  const { t } = useTranslation()
  if (rows.length === 0) return <p className="py-4 text-center text-sm text-wood-medium">{t('noData')}</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b-2 border-silver/40 text-start text-xs uppercase text-wood-medium font-bold">
            {head.map((h, i) => (
              <th key={i} className={`py-2 ${i === 0 ? 'text-start' : i >= 3 ? 'text-end' : 'text-start'}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-slate-100">
              {row.map((cell, j) => (
                <td key={j} className={`py-2 ${j === 0 ? 'font-semibold text-wood-dark' : j >= 3 ? 'text-mono text-end' : 'text-wood-medium'}`}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
