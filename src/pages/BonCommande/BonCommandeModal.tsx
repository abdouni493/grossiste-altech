import { useState, useMemo, useEffect } from 'react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import { Search, Plus, Trash2, Check, UserPlus, ShoppingCart, AlertTriangle } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { TierSelector, TierBadge } from '@/components/shared/TierUI'
import { useProductStore } from '@/store/useProductStore'
import { useClientStore } from '@/store/useClientStore'
import { useBonCommandeStore } from '@/store/useBonCommandeStore'
import { useTranslation } from '@/i18n/useTranslation'
import { formatMoney, formatNumber, round2, getPriceForTier, TIER_KEYS } from '@/utils/helpers'
import type { BonCommande, BonCommandeLine, BonCommandeStatus, Client, PriceTier, Product } from '@/types'

interface EditableLine extends BonCommandeLine {
  _key: string
  stock: number
  manuallyPriced: boolean
}

interface Props {
  open: boolean
  onClose: () => void
  editing?: BonCommande | null
}

export const BonCommandeModal = ({ open, onClose, editing }: Props) => {
  const { t } = useTranslation()
  const products = useProductStore((s) => s.products)
  const { clients, addClient } = useClientStore()
  const { addBonCommande, updateBonCommande } = useBonCommandeStore()

  const [lines, setLines] = useState<EditableLine[]>([])
  const [productQuery, setProductQuery] = useState('')

  const [client, setClient] = useState<Client | null>(null)
  const [clientQuery, setClientQuery] = useState('')
  const [walkIn, setWalkIn] = useState(true)
  const [activeTier, setActiveTier] = useState<PriceTier>(1)
  const [showNewClient, setShowNewClient] = useState(false)
  const [newClient, setNewClient] = useState<{ name: string; phone: string; priceTier: PriceTier }>({ name: '', phone: '', priceTier: 1 })

  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [note, setNote] = useState('')
  const [status, setStatus] = useState<BonCommandeStatus>('pending')

  useEffect(() => {
    if (!open) return
    if (editing) {
      setLines(
        editing.lines.map((l, i) => ({
          ...l,
          _key: `${l.productId}-${i}`,
          stock: products.find((p) => p.id === l.productId)?.quantity ?? 0,
          manuallyPriced: true,
        })),
      )
      setClient(clients.find((c) => c.id === editing.clientId) ?? null)
      setClientQuery(editing.clientName)
      setWalkIn(!editing.clientId)
      setActiveTier(editing.priceTier)
      setDate(format(new Date(editing.date), 'yyyy-MM-dd'))
      setNote(editing.note ?? '')
      setStatus(editing.status)
    } else {
      setLines([])
      setClient(null)
      setClientQuery('')
      setWalkIn(true)
      setActiveTier(1)
      setDate(format(new Date(), 'yyyy-MM-dd'))
      setNote('')
      setStatus('pending')
    }
    setProductQuery('')
    setShowNewClient(false)
  }, [open, editing]) // eslint-disable-line react-hooks/exhaustive-deps

  const total = useMemo(() => round2(lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0)), [lines])

  const productSuggestions = useMemo(() => {
    const q = productQuery.trim().toLowerCase()
    if (!q) return []
    return products.filter((p) => p.name.toLowerCase().includes(q) || p.barcode.includes(q)).slice(0, 6)
  }, [productQuery, products])

  const clientSuggestions = useMemo(() => {
    const q = clientQuery.trim().toLowerCase()
    if (!q || client) return []
    return clients.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)).slice(0, 5)
  }, [clientQuery, clients, client])

  const applyTier = (tier: PriceTier) => {
    setActiveTier(tier)
    setLines((prev) =>
      prev.map((l) => {
        if (l.manuallyPriced) return l
        const p = products.find((x) => x.id === l.productId)
        return p ? { ...l, unitPrice: getPriceForTier(p, tier), priceTier: tier } : l
      }),
    )
  }

  const selectClient = (c: Client) => {
    setClient(c)
    setClientQuery(c.name)
    setWalkIn(false)
    applyTier(c.priceTier)
    toast.success(`${t('appliedPrices')}: ${t(TIER_KEYS[c.priceTier])}`)
  }

  const clearClient = () => {
    setClient(null)
    setClientQuery('')
    applyTier(1)
  }

  const addLine = (p: Product) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === p.id)
      if (existing) {
        return prev.map((l) => (l.productId === p.id ? { ...l, quantity: l.quantity + 1 } : l))
      }
      return [
        ...prev,
        {
          _key: `${p.id}-${Date.now()}`,
          productId: p.id,
          productName: p.name,
          barcode: p.barcode,
          quantity: 1,
          unitPrice: getPriceForTier(p, activeTier),
          priceTier: activeTier,
          stock: p.quantity,
          manuallyPriced: false,
        },
      ]
    })
    setProductQuery('')
  }

  const updateLine = (key: string, patch: Partial<EditableLine>) =>
    setLines((prev) => prev.map((l) => (l._key === key ? { ...l, ...patch } : l)))

  const removeLine = (key: string) => setLines((prev) => prev.filter((l) => l._key !== key))

  const onProductKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    const code = productQuery.trim()
    if (!code) return
    const p = products.find((x) => x.barcode && x.barcode === code)
    if (p) addLine(p)
  }

  const handleNewClient = async () => {
    if (!newClient.name.trim()) {
      toast.error(t('required'))
      return
    }
    const created = await addClient({ name: newClient.name, phone: newClient.phone, priceTier: newClient.priceTier })
    setShowNewClient(false)
    setNewClient({ name: '', phone: '', priceTier: 1 })
    selectClient(created)
  }

  const submit = () => {
    if (lines.length === 0) {
      toast.error(t('emptyCart'))
      return
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const cleanLines: BonCommandeLine[] = lines.map(({ _key, stock, manuallyPriced, ...l }) => l)
    const payload = {
      clientId: client?.id ?? null,
      clientName: client?.name ?? (clientQuery || t('walkInClient')),
      priceTier: activeTier,
      lines: cleanLines,
      total,
      status,
      note: note || undefined,
      date: new Date(date).toISOString(),
    }
    if (editing) {
      updateBonCommande(editing.id, payload)
      toast.success(t('saved'))
    } else {
      addBonCommande(payload)
      toast.success(t('saved'))
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? t('editBonCommande') : t('newBonCommande')}
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>{t('cancel')}</Button>
          <Button onClick={submit}>
            <Check size={16} />
            {t('save')}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Products + lines */}
        <div className="lg:col-span-2">
          <h4 className="mb-2 flex items-center gap-2 font-bold text-wood-dark"><ShoppingCart size={18} />{t('products')}</h4>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-wood-medium/50" size={18} />
            <input
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
              onKeyDown={onProductKeyDown}
              placeholder={`${t('search')} (${t('productName')} / ${t('barcode')})`}
              className="input-wood ps-10"
            />
            {productQuery && productSuggestions.length > 0 && (
              <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-wood-light/30 bg-white shadow-wood-lg">
                {productSuggestions.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => addLine(p)}
                    className="flex w-full items-center justify-between px-3 py-2 text-start text-sm transition hover:bg-wood-cream"
                  >
                    <span className="font-medium text-wood-dark">{p.name}</span>
                    <span className="flex items-center gap-2 text-xs text-wood-medium">
                      <span className="text-mono">{formatMoney(getPriceForTier(p, activeTier))}</span>
                      <span>· {formatNumber(p.quantity)}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 space-y-2">
            {lines.length === 0 ? (
              <p className="rounded-xl border border-dashed border-wood-light/40 py-6 text-center text-sm text-wood-medium">{t('addProduct')}</p>
            ) : (
              lines.map((l) => {
                const short = l.quantity > l.stock
                return (
                  <div key={l._key} className="rounded-xl border border-wood-light/25 bg-wood-cream/20 p-3">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-wood-dark">{l.productName}</p>
                      <button onClick={() => removeLine(l._key)} className="rounded-lg p-1 text-terracotta hover:bg-terracotta/10"><Trash2 size={16} /></button>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      <label className="text-xs text-wood-medium">{t('quantity')}
                        <input type="number" min={1} value={l.quantity} onChange={(e) => updateLine(l._key, { quantity: Math.max(1, Math.floor(Number(e.target.value))) })} className="input-wood mt-0.5 py-1.5" />
                      </label>
                      <label className="text-xs text-wood-medium">{t('unitPrice')}
                        <input type="number" step="0.01" min={0} value={l.unitPrice} onChange={(e) => updateLine(l._key, { unitPrice: Number(e.target.value), manuallyPriced: true })} className="input-wood mt-0.5 py-1.5" />
                      </label>
                      <div className="text-xs text-wood-medium">{t('total')}
                        <p className="text-mono mt-2 font-bold text-wood-dark">{formatMoney(l.quantity * l.unitPrice)}</p>
                      </div>
                    </div>
                    {short && (
                      <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-orange-600">
                        <AlertTriangle size={12} />
                        {t('insufficientStock')} ({formatNumber(l.stock)} {t('inStock')})
                      </p>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Client + meta */}
        <div className="space-y-4">
          <div className="rounded-xl border border-wood-light/25 p-3">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="font-bold text-wood-dark">{t('client')}</h4>
              <label className="flex items-center gap-1.5 text-xs text-wood-medium">
                <input
                  type="checkbox"
                  checked={walkIn}
                  onChange={(e) => {
                    setWalkIn(e.target.checked)
                    if (e.target.checked) clearClient()
                  }}
                  className="accent-wood-warm"
                />
                {t('walkInClient')}
              </label>
            </div>

            {!walkIn &&
              (client ? (
                <div className="flex items-center justify-between rounded-lg bg-sage/10 px-3 py-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-wood-dark">{client.name}</p>
                      <TierBadge tier={client.priceTier} />
                    </div>
                    <p className="text-xs text-wood-medium">{client.phone || '—'}</p>
                  </div>
                  <button onClick={clearClient} className="text-terracotta">×</button>
                </div>
              ) : (
                <div className="relative">
                  <input value={clientQuery} onChange={(e) => setClientQuery(e.target.value)} placeholder={`${t('client')} (${t('name')} / ${t('phone')})`} className="input-wood py-1.5" />
                  {clientSuggestions.length > 0 && (
                    <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-wood-light/30 bg-white shadow-wood-lg">
                      {clientSuggestions.map((c) => (
                        <button key={c.id} onClick={() => selectClient(c)} className="flex w-full items-center justify-between px-3 py-2 text-start text-sm hover:bg-wood-cream">
                          <span>{c.name} · {c.phone}</span>
                          <TierBadge tier={c.priceTier} />
                        </button>
                      ))}
                    </div>
                  )}
                  <Button type="button" variant="outline" size="sm" className="mt-2 w-full" onClick={() => setShowNewClient((v) => !v)}><UserPlus size={14} />{t('newClient')}</Button>
                  {showNewClient && (
                    <div className="mt-2 space-y-2">
                      <input value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} placeholder={t('name')} className="input-wood py-1.5" />
                      <input value={newClient.phone} onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })} placeholder={t('phone')} className="input-wood py-1.5" />
                      <TierSelector size="sm" value={newClient.priceTier} onChange={(tier) => setNewClient({ ...newClient, priceTier: tier })} />
                      <Button type="button" variant="sage" size="sm" className="w-full" onClick={handleNewClient}><Plus size={14} />{t('add')}</Button>
                    </div>
                  )}
                </div>
              ))}

            <div className="mt-2">
              <p className="mb-1 text-[11px] font-medium text-wood-medium">{t('tarif')}</p>
              <TierSelector size="sm" value={activeTier} onChange={applyTier} />
            </div>
          </div>

          <div className="rounded-xl border border-wood-light/25 p-3">
            <div className="space-y-3">
              <Input label={t('date')} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              <Select label={t('orderStatus')} value={status} onChange={(e) => setStatus(e.target.value as BonCommandeStatus)}>
                <option value="pending">{t('statusPending')}</option>
                <option value="delivered">{t('statusDelivered')}</option>
                <option value="cancelled">{t('statusCancelled')}</option>
              </Select>
              <Textarea label={t('orderNote')} value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="flex items-center justify-between rounded-lg bg-wood-btn px-3 py-2 text-white">
                <span className="font-medium">{t('total')}</span>
                <span className="text-mono text-lg font-bold">{formatMoney(total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}
