import { useState, useMemo, useRef } from 'react'
import { useReactToPrint } from 'react-to-print'
import { format, startOfDay, endOfDay, startOfMonth, endOfMonth, subDays } from 'date-fns'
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
import {
  Printer,
  TrendingUp,
  TrendingDown,
  Boxes,
  Users,
  Tags,
  Layers,
  Wallet,
  ShoppingBag,
  Percent,
  PackageX,
} from 'lucide-react'
import { PageHeader } from '@/components/ui/Misc'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Input'
import { StatCard } from '@/components/ui/StatCard'
import { TierBadge } from '@/components/shared/TierUI'
import { useSalesStore } from '@/store/useSalesStore'
import { usePurchaseStore } from '@/store/usePurchaseStore'
import { useProductStore } from '@/store/useProductStore'
import { useClientStore } from '@/store/useClientStore'
import { useTranslation } from '@/i18n/useTranslation'
import { formatMoney, formatNumber, TIER_KEYS } from '@/utils/helpers'
import {
  periodSoldProducts,
  productSalesAnalysis,
  categoryBreakdown,
  deadStockAnalysis,
  tierBreakdown,
  topClients,
  clientStats,
  avgBasket,
  activeClientsCount,
} from '@/utils/calculations'
import type { PriceTier } from '@/types'

const TIER_COLORS: Record<PriceTier, string> = { 1: '#123E73', 2: '#3B82F6', 3: '#245C97' }
const CAT_COLORS = ['#071B34', '#123E73', '#245C97', '#3B82F6', '#22C55E', '#10B981', '#F59E0B', '#64748B']

type Preset = 'today' | '7d' | '30d' | 'month' | 'custom'

const Section = ({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) => (
  <section className="card-wood rounded-2xl p-5">
    <h2 className="mb-4 flex items-center gap-2 text-display text-lg font-bold text-wood-dark">
      <span className="text-wood-warm">{icon}</span>
      {title}
    </h2>
    {children}
  </section>
)

const Table = ({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) => {
  const { t } = useTranslation()
  if (rows.length === 0) return <p className="py-4 text-center text-sm text-wood-medium">{t('noData')}</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b-2 border-silver/40 text-xs uppercase text-wood-medium font-bold">
            {head.map((h, i) => (
              <th key={i} className={`py-2 ${i === 0 ? 'text-start' : 'text-end'}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-slate-100">
              {row.map((cell, j) => (
                <td key={j} className={`py-2 ${j === 0 ? 'font-semibold text-wood-dark' : 'text-mono text-end'}`}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export const AnalysePage = () => {
  const { t } = useTranslation()
  const sales = useSalesStore((s) => s.sales)
  const purchases = usePurchaseStore((s) => s.purchases)
  const { products, brands, categories } = useProductStore()
  const clients = useClientStore((s) => s.clients)

  const [preset, setPreset] = useState<Preset>('30d')
  const [from, setFrom] = useState(format(subDays(new Date(), 29), 'yyyy-MM-dd'))
  const [to, setTo] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [catFilter, setCatFilter] = useState('')
  const [brandFilter, setBrandFilter] = useState('')
  const [slowTab, setSlowTab] = useState<'slow' | 'dead'>('slow')

  const printRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({ content: () => printRef.current })

  const { start, end } = useMemo(() => {
    const now = new Date()
    switch (preset) {
      case 'today':
        return { start: startOfDay(now), end: endOfDay(now) }
      case '7d':
        return { start: startOfDay(subDays(now, 6)), end: endOfDay(now) }
      case '30d':
        return { start: startOfDay(subDays(now, 29)), end: endOfDay(now) }
      case 'month':
        return { start: startOfMonth(now), end: endOfMonth(now) }
      default:
        return { start: new Date(from), end: new Date(to + 'T23:59:59') }
    }
  }, [preset, from, to])

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])
  const matchesProduct = (id: string) => {
    const p = productById.get(id)
    return (!catFilter || p?.category === catFilter) && (!brandFilter || p?.brand === brandFilter)
  }
  const filteredProducts = useMemo(
    () => products.filter((p) => (!catFilter || p.category === catFilter) && (!brandFilter || p.brand === brandFilter)),
    [products, catFilter, brandFilter],
  )

  const data = useMemo(() => {
    const periodSales = sales.filter((s) => {
      const d = new Date(s.date)
      return d >= start && d <= end
    })
    const soldAll = periodSoldProducts(sales, products, start, end)
    const sold = soldAll.filter((r) => matchesProduct(r.productId))
    const revenue = sold.reduce((s, r) => s + r.revenue, 0)
    const margin = sold.reduce((s, r) => s + r.gain, 0)
    const units = sold.reduce((s, r) => s + r.quantity, 0)
    const marginPct = revenue > 0 ? (margin / revenue) * 100 : 0

    const velocity = productSalesAnalysis(sales, products, start, end).filter((r) => matchesProduct(r.productId))
    const bestByQty = velocity.filter((r) => r.quantity > 0).slice(0, 10)
    const bestByRevenue = [...bestByQty].sort((a, b) => b.revenue - a.revenue)
    const slowRotation = velocity
      .filter((r) => (productById.get(r.productId)?.quantity ?? 0) > 0)
      .sort((a, b) => a.quantity - b.quantity)
      .slice(0, 10)
    const dead = deadStockAnalysis(filteredProducts, sales, start, end)
    const immobilized = dead.reduce((s, r) => s + r.stockValue, 0)

    const tiers = tierBreakdown(sales, products, start, end)
    const tiersRevenue = tiers.reduce((s, x) => s + x.revenue, 0)

    const catsAll = categoryBreakdown(sales, purchases, products, start, end)
    const cats = catFilter ? catsAll.filter((c) => c.category === catFilter) : catsAll

    // Brand aggregation from sold products
    const brandMap = new Map<string, { brand: string; revenue: number; gain: number; qty: number }>()
    sold.forEach((r) => {
      const brand = productById.get(r.productId)?.brand || '—'
      const cur = brandMap.get(brand) ?? { brand, revenue: 0, gain: 0, qty: 0 }
      cur.revenue += r.revenue
      cur.gain += r.gain
      cur.qty += r.quantity
      brandMap.set(brand, cur)
    })
    const brandsAgg = [...brandMap.values()].sort((a, b) => b.revenue - a.revenue)

    const clientsTop = topClients(periodSales, 10).map((c) => ({
      ...c,
      tier: clients.find((cl) => cl.id === c.clientId)?.priceTier ?? 1,
      debt: clientStats(c.clientId, sales).totalDebt,
      count: periodSales.filter((s) => s.clientId === c.clientId).length,
    }))

    const lowStock = filteredProducts.filter((p) => p.quantity <= p.minQuantity)

    return {
      periodSales,
      revenue,
      margin,
      units,
      marginPct,
      salesCount: periodSales.length,
      basket: avgBasket(sales, start, end),
      activeClients: activeClientsCount(sales, start, end),
      bestByQty,
      bestByRevenue,
      slowRotation,
      dead,
      immobilized,
      tiers,
      tiersRevenue,
      cats,
      brandsAgg,
      clientsTop,
      lowStock,
    }
  }, [sales, purchases, products, clients, start, end, catFilter, brandFilter, filteredProducts]) // eslint-disable-line react-hooks/exhaustive-deps

  const presetBtn = (p: Preset, label: string) => (
    <button
      key={p}
      onClick={() => setPreset(p)}
      className={`rounded-lg px-3 py-1.5 text-xs transition-all ${
        preset === p ? 'bg-wood-btn text-white shadow-sm font-bold' : 'text-wood-medium/70 hover:bg-slate-50 font-semibold'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div>
      <PageHeader
        title={t('analyse')}
        actions={<Button variant="gold" onClick={handlePrint}><Printer size={16} />{t('print')}</Button>}
      />

      {/* Filters */}
      <div className="card-wood mb-5 flex flex-wrap items-center gap-3 rounded-2xl p-4">
        <div className="inline-flex rounded-xl border border-silver/40 bg-white p-1 shadow-sm">
          {presetBtn('today', t('today'))}
          {presetBtn('7d', t('last7Days'))}
          {presetBtn('30d', t('last30Days'))}
          {presetBtn('month', t('thisMonth'))}
          {presetBtn('custom', t('customPeriod'))}
        </div>
        {preset === 'custom' && (
          <div className="flex items-center gap-2">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input-wood py-1.5" />
            <span className="text-xs text-wood-medium">→</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input-wood py-1.5" />
          </div>
        )}
        <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="max-w-[180px]">
          <option value="">{t('all')} — {t('category')}</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} className="max-w-[180px]">
          <option value="">{t('all')} — {t('brand')}</option>
          {brands.map((b) => <option key={b} value={b}>{b}</option>)}
        </Select>
      </div>

      <div ref={printRef} className="print-area space-y-6">
        <div className="hidden print:block">
          <h1 className="text-display text-2xl font-bold text-wood-dark">{t('analyse')}</h1>
          <p className="text-sm text-wood-medium">{format(start, 'dd/MM/yyyy')} → {format(end, 'dd/MM/yyyy')}</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          <StatCard index={0} icon={<TrendingUp size={20} />} label={t('turnover')} value={data.revenue} decimals accent="from-green-600 to-green-700 shadow-sm" />
          <StatCard index={1} icon={<Percent size={20} />} label={t('grossMargin')} value={data.margin} decimals accent="from-indigo-600 to-indigo-750 shadow-sm" hint={`${data.marginPct.toFixed(1)} % ${t('marginRate')}`} />
          <StatCard index={2} icon={<Boxes size={20} />} label={t('unitsSold')} value={data.units} accent="from-blue-600 to-blue-750 shadow-sm" />
          <StatCard index={3} icon={<ShoppingBag size={20} />} label={t('salesCount')} value={data.salesCount} accent="from-blue-700 to-blue-800 shadow-sm" />
          <StatCard index={4} icon={<Wallet size={20} />} label={t('avgBasket')} value={data.basket} decimals accent="from-slate-600 to-slate-700 shadow-sm" />
          <StatCard index={5} icon={<Users size={20} />} label={t('activeClients')} value={data.activeClients} accent="from-amber-500 to-amber-650 shadow-sm" />
        </div>

        {/* Best sellers */}
        <Section title={t('bestSellers')} icon={<TrendingUp size={18} />}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Table
              head={[t('productName'), t('category'), t('qtySold'), t('turnover'), t('margin')]}
              rows={data.bestByQty.map((p) => [p.name, p.category, formatNumber(p.quantity), formatMoney(p.revenue), formatMoney(p.gain)])}
            />
            {data.bestByRevenue.length > 0 && (
              <div className="print:hidden">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.bestByRevenue} layout="vertical" margin={{ left: 8, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#C7CCD540" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10, fill: '#123E73' }} />
                    <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 9, fill: '#123E73' }} />
                    <Tooltip formatter={(v: number) => formatMoney(v)} contentStyle={{ borderRadius: 12, border: '1px solid rgba(199,204,213,0.4)', boxShadow: '0 4px 20px rgba(7, 27, 52, 0.08)' }} />
                    <Bar dataKey="revenue" name={t('turnover')} fill="#123E73" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </Section>

        {/* Slow movers & dead stock */}
        <Section title={`${t('slowMovers')} & ${t('deadStock')}`} icon={<TrendingDown size={18} />}>
          <div className="mb-3 inline-flex rounded-xl border border-silver/40 bg-white p-1 shadow-sm print:hidden">
            <button onClick={() => setSlowTab('slow')} className={`rounded-lg px-3 py-1.5 text-xs transition-all ${slowTab === 'slow' ? 'bg-wood-btn text-white shadow-sm font-bold' : 'text-wood-medium/70 hover:bg-slate-50 font-semibold'}`}>{t('slowMovers')}</button>
            <button onClick={() => setSlowTab('dead')} className={`rounded-lg px-3 py-1.5 text-xs transition-all ${slowTab === 'dead' ? 'bg-wood-btn text-white shadow-sm font-bold' : 'text-wood-medium/70 hover:bg-slate-50 font-semibold'}`}>{t('deadStock')}</button>
          </div>

          <div className={slowTab === 'slow' ? '' : 'hidden print:block'}>
            <h3 className="mb-2 text-sm font-bold text-wood-dark print:mt-4">{t('slowMovers')}</h3>
            <Table
              head={[t('productName'), t('qtySold'), t('stockRemaining'), t('daysSinceLastSale')]}
              rows={data.slowRotation.map((p) => {
                const stock = productById.get(p.productId)?.quantity ?? 0
                const dead = data.dead.find((d) => d.product.id === p.productId)
                return [p.name, formatNumber(p.quantity), formatNumber(stock), dead?.daysSinceLastSale != null ? formatNumber(dead.daysSinceLastSale) : '—']
              })}
            />
          </div>

          <div className={slowTab === 'dead' ? '' : 'hidden print:block'}>
            <div className="mb-2 flex items-center justify-between print:mt-4">
              <h3 className="text-sm font-bold text-wood-dark">{t('deadStock')}</h3>
              <span className="rounded-lg bg-red-50 border border-red-200/50 px-3 py-1 text-xs font-bold text-red-650">
                {t('immobilizedCapital')}: {formatMoney(data.immobilized)}
              </span>
            </div>
            <Table
              head={[t('productName'), t('stockRemaining'), t('immobilizedCapital'), t('daysSinceLastSale'), '']}
              rows={data.dead.slice(0, 20).map((d) => {
                const promo = d.daysSinceLastSale == null || d.daysSinceLastSale > 60
                return [
                  d.product.name,
                  formatNumber(d.stockQty),
                  formatMoney(d.stockValue),
                  d.daysSinceLastSale == null ? t('neverSold') : formatNumber(d.daysSinceLastSale),
                  promo && d.stockQty > 0 ? <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{t('suggestedPromo')}</span> : '',
                ]
              })}
            />
          </div>
        </Section>

        {/* Tier breakdown */}
        <Section title={t('tierBreakdownTitle')} icon={<Layers size={18} />}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {data.tiersRevenue > 0 && (
              <div className="print:hidden">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={data.tiers.filter((x) => x.revenue > 0)} dataKey="revenue" nameKey="tier" cx="50%" cy="50%" outerRadius={90} label={(e: any) => t(TIER_KEYS[e.tier as PriceTier])}>
                      {data.tiers.filter((x) => x.revenue > 0).map((x) => (
                        <Cell key={x.tier} fill={TIER_COLORS[x.tier]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatMoney(v)} contentStyle={{ borderRadius: 12, border: '1px solid rgba(199,204,213,0.4)', boxShadow: '0 4px 20px rgba(7, 27, 52, 0.08)' }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} formatter={(value) => t(TIER_KEYS[Number(value) as PriceTier])} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <Table
              head={[t('priceTier'), t('turnover'), t('margin'), t('share')]}
              rows={data.tiers.map((x) => [
                t(TIER_KEYS[x.tier]),
                formatMoney(x.revenue),
                formatMoney(x.gain),
                `${data.tiersRevenue > 0 ? ((x.revenue / data.tiersRevenue) * 100).toFixed(1) : '0'} %`,
              ])}
            />
          </div>
        </Section>

        {/* Categories & brands */}
        <Section title={t('categoriesBrands')} icon={<Tags size={18} />}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-bold text-wood-dark">{t('category')}</h3>
              {data.cats.length > 0 && (
                <div className="print:hidden">
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={data.cats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#C7CCD540" />
                      <XAxis dataKey="category" tick={{ fontSize: 9, fill: '#123E73' }} interval={0} angle={-15} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 10, fill: '#123E73' }} />
                      <Tooltip formatter={(v: number) => formatMoney(v)} contentStyle={{ borderRadius: 12, border: '1px solid rgba(199,204,213,0.4)', boxShadow: '0 4px 20px rgba(7, 27, 52, 0.08)' }} />
                      <Bar dataKey="salesRevenue" name={t('turnover')} fill="#123E73" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              <Table
                head={[t('category'), t('turnover'), t('totalGain'), t('qtySold')]}
                rows={data.cats.map((c) => [c.category, formatMoney(c.salesRevenue), formatMoney(c.gain), formatNumber(c.qtySold)])}
              />
            </div>
            <div>
              <h3 className="mb-2 text-sm font-bold text-wood-dark">{t('brandsLabel')}</h3>
              <Table
                head={[t('brand'), t('turnover'), t('margin'), t('qtySold')]}
                rows={data.brandsAgg.map((b) => [b.brand, formatMoney(b.revenue), formatMoney(b.gain), formatNumber(b.qty)])}
              />
            </div>
          </div>
        </Section>

        {/* Top clients */}
        <Section title={t('clientsTop')} icon={<Users size={18} />}>
          <Table
            head={[t('client'), t('priceTier'), t('turnover'), t('salesCount'), t('totalDebt')]}
            rows={data.clientsTop.map((c) => [
              c.name,
              <TierBadge tier={c.tier as PriceTier} />,
              formatMoney(c.amount),
              formatNumber(c.count),
              formatMoney(c.debt),
            ])}
          />
        </Section>

        {/* Stock alerts / reorder */}
        <Section title={`${t('stockAlerts')} — ${t('reorderSuggestions')}`} icon={<PackageX size={18} />}>
          <Table
            head={[t('productName'), t('stockRemaining'), t('minQuantity'), t('purchasePrice')]}
            rows={data.lowStock.map((p) => [p.name, formatNumber(p.quantity), formatNumber(p.minQuantity), formatMoney(p.purchasePrice)])}
          />
        </Section>
      </div>
    </div>
  )
}
