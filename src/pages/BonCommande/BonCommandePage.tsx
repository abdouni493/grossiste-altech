import { useState, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useReactToPrint } from 'react-to-print'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { Plus, Eye, Pencil, Printer, Trash2, FileText, ArrowRightLeft, Ban } from 'lucide-react'
import { PageHeader, SearchInput, EmptyState, ViewToggle } from '@/components/ui/Misc'
import { Button } from '@/components/ui/Button'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Select } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { BonCommandeModal } from './BonCommandeModal'
import { BonCommandePrint } from '@/components/shared/BonCommandePrint'
import { TierBadge } from '@/components/shared/TierUI'
import { useBonCommandeStore } from '@/store/useBonCommandeStore'
import { useProductStore } from '@/store/useProductStore'
import { useSalesStore } from '@/store/useSalesStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useAuthStore } from '@/store/useAuthStore'
import { useTranslation } from '@/i18n/useTranslation'
import { formatMoney, formatNumber, round2, can } from '@/utils/helpers'
import { cardVariants, staggerContainer } from '@/utils/animations'
import type { BonCommande, BonCommandeStatus, SaleLine, ActionKey } from '@/types'

const statusTone: Record<BonCommandeStatus, Tone> = {
  pending: 'partial',
  delivered: 'paid',
  cancelled: 'unpaid',
}

export const BonCommandePage = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { bonCommandes, deleteBonCommande, updateBonCommande } = useBonCommandeStore()
  const products = useProductStore((s) => s.products)
  const reduceStock = useProductStore((s) => s.reduceStock)
  const addSale = useSalesStore((s) => s.addSale)
  const settings = useSettingsStore((s) => s.settings)
  const currentUser = useAuthStore((s) => s.currentUser)
  const perm = (a: ActionKey) => can(currentUser?.permissions, 'bonCommande', a)

  const [view, setView] = useState<'cards' | 'table'>('table')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [tierFilter, setTierFilter] = useState<'' | 1 | 2 | 3>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<BonCommande | null>(null)
  const [viewing, setViewing] = useState<BonCommande | null>(null)
  const [deleting, setDeleting] = useState<BonCommande | null>(null)
  const [cancelling, setCancelling] = useState<BonCommande | null>(null)
  const [printDoc, setPrintDoc] = useState<BonCommande | null>(null)
  const printRef = useRef<HTMLDivElement>(null)

  const handlePrint = useReactToPrint({ content: () => printRef.current })
  const doPrint = (b: BonCommande) => {
    setPrintDoc(b)
    setTimeout(() => handlePrint(), 80)
  }

  const filtered = useMemo(() => {
    return bonCommandes.filter((b) => {
      const q = search.trim().toLowerCase()
      const matchSearch =
        !q ||
        b.reference.toLowerCase().includes(q) ||
        b.clientName.toLowerCase().includes(q) ||
        b.lines.some((l) => l.productName.toLowerCase().includes(q))
      const matchStatus = !statusFilter || b.status === statusFilter
      const matchTier = !tierFilter || b.priceTier === tierFilter
      const d = new Date(b.date)
      const matchFrom = !fromDate || d >= new Date(fromDate)
      const matchTo = !toDate || d <= new Date(toDate + 'T23:59:59')
      return matchSearch && matchStatus && matchTier && matchFrom && matchTo
    })
  }, [bonCommandes, search, statusFilter, tierFilter, fromDate, toDate])

  const statusLabel = (s: BonCommandeStatus) =>
    s === 'delivered' ? t('statusDelivered') : s === 'cancelled' ? t('statusCancelled') : t('statusPending')

  const openNew = () => {
    setEditing(null)
    setModalOpen(true)
  }
  const openEdit = (b: BonCommande) => {
    setEditing(b)
    setModalOpen(true)
  }

  const convert = async (bc: BonCommande) => {
    const saleLines: SaleLine[] = []
    let clamped = false
    bc.lines.forEach((l) => {
      const avail = products.find((p) => p.id === l.productId)?.quantity ?? 0
      const qty = Math.min(l.quantity, avail)
      if (qty < l.quantity) clamped = true
      if (qty > 0) {
        saleLines.push({
          productId: l.productId,
          productName: l.productName,
          barcode: l.barcode,
          quantity: qty,
          unitPrice: l.unitPrice,
          priceTier: l.priceTier,
        })
      }
    })
    if (saleLines.length === 0) {
      toast.error(t('outOfStock'))
      return
    }
    const subtotal = round2(saleLines.reduce((s, l) => s + l.quantity * l.unitPrice, 0))
    const created = await addSale({
      clientId: bc.clientId,
      clientName: bc.clientName,
      priceTier: bc.priceTier,
      lines: saleLines,
      subtotal,
      discount: 0,
      total: subtotal,
      paid: 0,
      payments: [],
      date: new Date().toISOString(),
    })
    saleLines.forEach((l) => reduceStock(l.productId, l.quantity))
    updateBonCommande(bc.id, { status: 'delivered', saleId: created.id })
    if (clamped) toast(t('insufficientStock'), { icon: '⚠️' })
    toast.success(t('orderConverted'))
    navigate('/sales')
  }

  const articles = (b: BonCommande) => b.lines.reduce((s, l) => s + l.quantity, 0)

  return (
    <div>
      <PageHeader
        title={t('bonCommande')}
        subtitle={`${bonCommandes.length}`}
        actions={
          <div className="flex items-center gap-2">
            <ViewToggle view={view} onChange={setView} labels={{ cards: t('cardView'), table: t('tableView') }} />
            {perm('create') && (
              <Button onClick={openNew}>
                <Plus size={18} />
                {t('newBonCommande')}
              </Button>
            )}
          </div>
        }
      />

      {/* Filters */}
      <div className="card-wood mb-5 flex flex-wrap items-center gap-3 rounded-2xl p-4">
        <SearchInput value={search} onChange={setSearch} placeholder={`${t('search')} (${t('reference')} / ${t('client')} / ${t('productName')})`} className="min-w-[220px] flex-1" />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="max-w-[170px]">
          <option value="">{t('all')} — {t('orderStatus')}</option>
          <option value="pending">{t('statusPending')}</option>
          <option value="delivered">{t('statusDelivered')}</option>
          <option value="cancelled">{t('statusCancelled')}</option>
        </Select>
        <Select value={tierFilter === '' ? '' : String(tierFilter)} onChange={(e) => setTierFilter(e.target.value === '' ? '' : (Number(e.target.value) as 1 | 2 | 3))} className="max-w-[180px]">
          <option value="">{t('all')} — {t('priceTier')}</option>
          <option value="1">{t('tierDetail')}</option>
          <option value="2">{t('tierGros')}</option>
          <option value="3">{t('tierRevendeur')}</option>
        </Select>
        <div className="flex items-center gap-2">
          <span className="text-xs text-wood-medium">{t('from')}</span>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="input-wood py-1.5" />
          <span className="text-xs text-wood-medium">{t('to')}</span>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="input-wood py-1.5" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={t('noData')}
          hint={t('noDataHint')}
          icon={<FileText size={40} />}
          action={perm('create') ? <Button onClick={openNew}><Plus size={18} />{t('newBonCommande')}</Button> : undefined}
        />
      ) : view === 'cards' ? (
        <motion.div variants={staggerContainer} initial="initial" animate="animate" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {filtered.map((b, i) => (
              <motion.div key={b.id} variants={cardVariants} custom={i} layout whileHover={{ y: -4 }} className="card-wood rounded-2xl p-4">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <p className="text-mono font-bold text-wood-dark">{b.reference}</p>
                    <p className="flex items-center gap-1.5 text-sm text-wood-medium"><span className="truncate">{b.clientName}</span><TierBadge tier={b.priceTier} /></p>
                  </div>
                  <Badge tone={statusTone[b.status]}>{statusLabel(b.status)}</Badge>
                </div>
                <p className="mt-1 text-xs text-wood-medium">{format(new Date(b.date), 'dd/MM/yyyy')}</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-center text-sm">
                  <div className="rounded-lg bg-wood-cream/40 py-1.5"><p className="text-[10px] text-wood-medium">{t('articlesCount')}</p><p className="text-mono font-bold">{formatNumber(articles(b))}</p></div>
                  <div className="rounded-lg bg-sage/10 py-1.5"><p className="text-[10px] text-wood-medium">{t('total')}</p><p className="text-mono font-bold text-sage">{formatMoney(b.total)}</p></div>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-wood-light/20 pt-3">
                  <Button size="sm" variant="outline" onClick={() => setViewing(b)} title={t('view')}><Eye size={15} /></Button>
                  {b.status === 'pending' && perm('edit') && <Button size="sm" variant="outline" onClick={() => openEdit(b)} title={t('edit')}><Pencil size={15} /></Button>}
                  {perm('print') && <Button size="sm" variant="gold" onClick={() => doPrint(b)} title={t('print')}><Printer size={15} /></Button>}
                  {b.status === 'pending' && perm('edit') && <Button size="sm" variant="sage" onClick={() => convert(b)} title={t('convertToSale')}><ArrowRightLeft size={15} /></Button>}
                  {b.status === 'pending' && perm('edit') && <Button size="sm" variant="outline" onClick={() => setCancelling(b)} title={t('cancelOrder')}><Ban size={15} /></Button>}
                  {perm('delete') && <Button size="sm" variant="danger" onClick={() => setDeleting(b)} title={t('delete')}><Trash2 size={15} /></Button>}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <div className="card-wood overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-wood-header text-white">
                <tr>
                  <th className="px-4 py-3 text-start">{t('reference')}</th>
                  <th className="px-4 py-3 text-start">{t('date')}</th>
                  <th className="px-4 py-3 text-start">{t('client')}</th>
                  <th className="px-4 py-3 text-center">{t('articlesCount')}</th>
                  <th className="px-4 py-3 text-end">{t('total')}</th>
                  <th className="px-4 py-3 text-center">{t('orderStatus')}</th>
                  <th className="px-4 py-3 text-center">{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => (
                  <tr key={b.id} className="border-b border-wood-light/15 hover:bg-wood-cream/30">
                    <td className="text-mono px-4 py-2.5 font-semibold">{b.reference}</td>
                    <td className="px-4 py-2.5 text-wood-medium">{format(new Date(b.date), 'dd/MM/yyyy')}</td>
                    <td className="px-4 py-2.5"><span className="flex items-center gap-1.5">{b.clientName}<TierBadge tier={b.priceTier} /></span></td>
                    <td className="text-mono px-4 py-2.5 text-center">{formatNumber(articles(b))}</td>
                    <td className="text-mono px-4 py-2.5 text-end text-sage">{formatMoney(b.total)}</td>
                    <td className="px-4 py-2.5 text-center"><Badge tone={statusTone[b.status]}>{statusLabel(b.status)}</Badge></td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-center gap-1">
                        <button onClick={() => setViewing(b)} title={t('view')} className="rounded-lg p-1.5 text-wood-medium hover:bg-wood-cream"><Eye size={16} /></button>
                        {b.status === 'pending' && perm('edit') && <button onClick={() => openEdit(b)} title={t('edit')} className="rounded-lg p-1.5 text-wood-warm hover:bg-wood-cream"><Pencil size={16} /></button>}
                        {perm('print') && <button onClick={() => doPrint(b)} title={t('print')} className="rounded-lg p-1.5 text-gold hover:bg-gold/10"><Printer size={16} /></button>}
                        {b.status === 'pending' && perm('edit') && <button onClick={() => convert(b)} title={t('convertToSale')} className="rounded-lg p-1.5 text-sage hover:bg-sage/10"><ArrowRightLeft size={16} /></button>}
                        {b.status === 'pending' && perm('edit') && <button onClick={() => setCancelling(b)} title={t('cancelOrder')} className="rounded-lg p-1.5 text-orange-500 hover:bg-orange-50"><Ban size={16} /></button>}
                        {perm('delete') && <button onClick={() => setDeleting(b)} title={t('delete')} className="rounded-lg p-1.5 text-terracotta hover:bg-terracotta/10"><Trash2 size={16} /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <BonCommandeModal open={modalOpen} onClose={() => setModalOpen(false)} editing={editing} />

      {/* View */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.reference} subtitle={viewing?.clientName} size="lg">
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone={statusTone[viewing.status]}>{statusLabel(viewing.status)}</Badge>
              <span className="text-sm text-wood-medium">{t('tarif')}:</span>
              <TierBadge tier={viewing.priceTier} />
              <span className="text-sm text-wood-medium">{format(new Date(viewing.date), 'dd/MM/yyyy')}</span>
            </div>
            <table className="w-full text-sm">
              <thead><tr className="border-b border-wood-light/30 text-xs uppercase text-wood-medium"><th className="py-2 text-start">{t('productName')}</th><th className="py-2 text-center">{t('quantity')}</th><th className="py-2 text-center">{t('tarif')}</th><th className="py-2 text-end">{t('unitPrice')}</th><th className="py-2 text-end">{t('total')}</th></tr></thead>
              <tbody>
                {viewing.lines.map((l, i) => (
                  <tr key={i} className="border-b border-wood-cream"><td className="py-2 font-medium">{l.productName}</td><td className="py-2 text-center">{formatNumber(l.quantity)}</td><td className="py-2 text-center"><TierBadge tier={l.priceTier} /></td><td className="text-mono py-2 text-end">{formatMoney(l.unitPrice)}</td><td className="text-mono py-2 text-end font-semibold">{formatMoney(l.quantity * l.unitPrice)}</td></tr>
                ))}
              </tbody>
            </table>
            {viewing.note && <p className="rounded-xl bg-wood-cream/40 p-3 text-sm"><span className="font-semibold text-wood-medium">{t('orderNote')}: </span>{viewing.note}</p>}
            <div className="flex items-center justify-end gap-2">
              <span className="text-wood-medium">{t('total')}:</span>
              <span className="text-mono text-lg font-bold text-wood-dark">{formatMoney(viewing.total)}</span>
            </div>
            <div className="flex justify-end gap-2">
              {perm('print') && <Button variant="gold" onClick={() => doPrint(viewing)}><Printer size={15} />{t('print')}</Button>}
              {viewing.status === 'pending' && perm('edit') && <Button variant="sage" onClick={() => { const b = viewing; setViewing(null); convert(b) }}><ArrowRightLeft size={15} />{t('convertToSale')}</Button>}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => { if (deleting) { deleteBonCommande(deleting.id); toast.success(t('deleted')) } }}
      />

      <ConfirmDialog
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        onConfirm={() => { if (cancelling) { updateBonCommande(cancelling.id, { status: 'cancelled' }); toast.success(t('saved')) } }}
        title={t('cancelOrder')}
        message={t('cancelOrderConfirm')}
        confirmLabel={t('confirm')}
      />

      <div className="hidden">{printDoc && <BonCommandePrint ref={printRef} bon={printDoc} settings={settings} />}</div>
    </div>
  )
}
