import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  Cloud,
  CloudOff,
  FilePlus2,
  FolderOpen,
  LogOut,
  RefreshCw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Store,
} from 'lucide-react'
import AdminLoginView from './components/AdminLoginView'
import BrandLogo from './components/BrandLogo'
import BreakdownQuoteBuilder from './components/BreakdownQuoteBuilder'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { TabsList, TabsTrigger } from '@/components/ui/tabs'
import CartDrawer from './components/CartDrawer'
import BankBridgeLanding from './components/BankBridgeLanding'
import CatalogSettingsView from './components/CatalogSettingsView'
import ClientModal from './components/ClientModal'
import ClientsFolderView from './components/ClientsFolderView'
import ImageLightbox from './components/ImageLightbox'
import Laser360Studio from './components/Laser360Studio'
import LaserQuoteBuilder from './components/LaserQuoteBuilder'
import OrdersListView from './components/OrdersListView'
import PaymentModal from './components/PaymentModal'
import {
  PwaInstallGuideDialog,
  PwaMobileInstallBanner,
  PwaOfflineBanner,
  PwaUpdateBanner,
  usePwaInstall,
} from './components/PwaInstallControl'
import QuotePrintModal from './components/QuotePrintModal'
import StorefrontView from './components/StorefrontView'
import { clearAdminSession, getAdminSession } from './lib/adminAuth'
import { calculateQuoteTotals, generateOrderFolio, isBreakdownOrder } from './lib/pricing'
import {
  createId,
  exportStoreJson,
  loadStore,
  resetCatalogDefaults,
  saveStore,
} from './lib/storage'
import {
  deleteCloudClient,
  deleteCloudOrder,
  fetchCloudState,
  isSupabaseConfigured,
  pushFullStoreToCloud,
  upsertCloudClient,
  upsertCloudOrder,
  upsertCloudSettings,
} from './lib/supabaseSync'

const NAV_TABS = [
  { id: 'clientes', label: 'Clientes', fullLabel: 'Carpeta de Clientes', icon: FolderOpen },
  { id: 'cotizar', label: 'Cotizar', fullLabel: 'Levantar Pedido / Cotizar', icon: FilePlus2 },
  { id: 'propuesta360', label: '360°', fullLabel: 'Propuesta 360°', icon: Sparkles },
  { id: 'pedidos', label: 'Pedidos', fullLabel: 'Pedidos y Cotizaciones', icon: ClipboardList },
  { id: 'catalogo', label: 'Catálogo', fullLabel: 'Catálogo y Precios', icon: SlidersHorizontal },
]

const CART_STORAGE_KEY = 'ingeniebros3d_cart_v1'

function loadCart() {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function App() {
  const urlParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
  if (
    urlParams?.get('pagar') === '1' ||
    (urlParams?.get('copiar-clabe') === '1' && urlParams.get('clabe'))
  ) {
    return <BankBridgeLanding params={urlParams} />
  }
  const startInAdmin = urlParams?.get('admin') === '1'
  const rawTab = urlParams?.get('tab') || ''
  const initialTab = NAV_TABS.some((t) => t.id === rawTab) ? rawTab : 'clientes'
  const rawSection = urlParams?.get('section') || ''
  const initialSection = rawSection === 'impresion-3d' ? 'impresion-3d' : 'termo-laser'
  return (
    <StudioApp
      initialMode={startInAdmin ? 'admin' : 'store'}
      initialTab={initialTab}
      initialSection={initialSection}
    />
  )
}

function StudioApp({
  initialMode = 'store',
  initialTab = 'clientes',
  initialSection = 'termo-laser',
}) {
  const pwa = usePwaInstall()
  const [appMode, setAppMode] = useState(initialMode) // 'store' | 'admin'
  const [adminSession, setAdminSession] = useState(() => getAdminSession())
  const [store, setStore] = useState(() => loadStore())
  const [cartItems, setCartItems] = useState(() => loadCart())
  const [cartOpen, setCartOpen] = useState(false)
  const [activeTab, setActiveTab] = useState(initialTab)
  const [quoteSection, setQuoteSection] = useState(initialSection) // 'termo-laser' | 'impresion-3d'
  const [selectedClientId, setSelectedClientId] = useState(() => store.clients[0]?.id || '')
  const [orderClientPreselect, setOrderClientPreselect] = useState('')
  const [editingOrder, setEditingOrder] = useState(null)
  const [pendingProposal360, setPendingProposal360] = useState(null)
  const [quoteModalOrderId, setQuoteModalOrderId] = useState('')
  const [paymentModalOrderId, setPaymentModalOrderId] = useState('')
  const [lightboxState, setLightboxState] = useState(null)
  const [clientModalState, setClientModalState] = useState({ open: false, client: null })
  const [catalogVersion, setCatalogVersion] = useState(0)
  const [toast, setToast] = useState('')
  const [cloudStatus, setCloudStatus] = useState(() =>
    isSupabaseConfigured() ? 'syncing' : 'local',
  )

  useEffect(() => {
    saveStore(store)
  }, [store])

  // Sincronización inicial con la base de datos compartida de Supabase (ChaMecanics)
  useEffect(() => {
    if (!isSupabaseConfigured()) return
    let active = true

    const syncFromCloud = async () => {
      setCloudStatus('syncing')
      const res = await fetchCloudState()
      if (!active) return

      if (!res.ok) {
        setCloudStatus('error')
        return
      }

      if (res.hasCloudData && res.data) {
        setStore((prev) => ({
          ...prev,
          business: res.data.business ? { ...prev.business, ...res.data.business } : prev.business,
          tumblers: res.data.tumblers || prev.tumblers,
          engravingTypes: res.data.engravingTypes || prev.engravingTypes,
          volumeTiers: res.data.volumeTiers || prev.volumeTiers,
          clients: res.data.clients,
          orders: res.data.orders,
        }))
        if (res.data.clients.length > 0) {
          setSelectedClientId((prevId) => prevId || res.data.clients[0].id)
        }
        setCatalogVersion((v) => v + 1)
      } else {
        await pushFullStoreToCloud(store)
      }
      if (active) setCloudStatus('connected')
    }

    syncFromCloud()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Al recuperar conexión en móvil/PWA, resincronizar cambios locales con Supabase
  useEffect(() => {
    if (!isSupabaseConfigured()) return
    const handleReconnect = async () => {
      setCloudStatus('syncing')
      const res = await pushFullStoreToCloud(store)
      setCloudStatus(res.ok ? 'connected' : 'error')
      if (res.ok) {
        showToast('Conexión recuperada · Datos sincronizados con Supabase.')
      }
    }
    window.addEventListener('online', handleReconnect)
    return () => window.removeEventListener('online', handleReconnect)
  }, [store])

  const runCloudSyncTask = async (taskFn) => {
    if (!isSupabaseConfigured()) return
    setCloudStatus('syncing')
    const res = await taskFn()
    setCloudStatus(res?.ok ? 'connected' : 'error')
  }

  const handleManualCloudSync = async () => {
    if (!isSupabaseConfigured()) {
      showToast('Modo local activo. Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.')
      return
    }
    setCloudStatus('syncing')
    const pushRes = await pushFullStoreToCloud(store)
    if (!pushRes.ok) {
      setCloudStatus('error')
      showToast('No se pudo conectar con Supabase. Verifica las tablas ing3d_*.')
      return
    }
    const pullRes = await fetchCloudState()
    if (pullRes.ok && pullRes.data) {
      setStore((prev) => ({
        ...prev,
        business: pullRes.data.business
          ? { ...prev.business, ...pullRes.data.business }
          : prev.business,
        tumblers: pullRes.data.tumblers || prev.tumblers,
        engravingTypes: pullRes.data.engravingTypes || prev.engravingTypes,
        volumeTiers: pullRes.data.volumeTiers || prev.volumeTiers,
        clients: pullRes.data.clients,
        orders: pullRes.data.orders,
      }))
      setCloudStatus('connected')
      showToast('Sincronizado con la base de datos compartida en Supabase.')
    } else {
      setCloudStatus('error')
    }
  }

  useEffect(() => {
    const brand = store.business?.name || 'Ingeniebros 3D'
    document.title =
      appMode === 'admin'
        ? adminSession
          ? `Panel Admin | ${brand} — Clientes, Cotizador y Pedidos`
          : `Acceso Admin | ${brand}`
        : `${brand} | Termos con Grabado Láser 360° e Impresión 3D en México`
  }, [appMode, adminSession, store.business?.name])

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems))
    } catch {
      // ignorar cuota
    }
  }, [cartItems])

  const cartUnitsCount = useMemo(
    () => cartItems.reduce((acc, item) => acc + (Number(item.quantity) || 1), 0),
    [cartItems],
  )

  const handleAddToCart = (cartItem) => {
    setCartItems((prev) => [...prev, cartItem])
    setCartOpen(true)
    showToast(`${cartItem.tumblerName} agregado al carrito.`)
  }

  const handleUpdateCartQty = (itemId, qty) => {
    setCartItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, quantity: Math.max(1, qty) } : it)),
    )
  }

  const handleRemoveCartItem = (itemId) => {
    setCartItems((prev) => prev.filter((it) => it.id !== itemId))
  }

  const handleSubmitStorefrontOrder = ({
    customer,
    deliveryDate,
    generalNotes,
    includeIva,
    items,
  }) => {
    const nowIso = new Date().toISOString()
    const cleanPhone = customer.phone.replace(/\D/g, '')

    // Buscar si ya existe el cliente por teléfono o nombre exacto para conservar su carpeta
    let targetClient = store.clients.find((c) => {
      const cDigits = String(c.phone || '').replace(/\D/g, '')
      if (cleanPhone && cDigits && cDigits === cleanPhone) return true
      return c.name.trim().toLowerCase() === customer.name.trim().toLowerCase()
    })

    let isNewClient = false
    if (!targetClient) {
      isNewClient = true
      targetClient = {
        id: createId('cli'),
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        company: customer.company,
        notes: 'Cliente registrado desde la Tienda Online Ingeniebros 3D.',
        createdAt: nowIso,
      }
    }

    const folio = generateOrderFolio(store.orders)
    const totals = calculateQuoteTotals({
      items,
      applyVolumeDiscount: true,
      volumeTiers: store.volumeTiers,
      extraDiscountPercent: 0,
      includeIva,
      depositAmount: 0,
    })

    const newOrder = {
      id: createId('ord'),
      folio,
      sectionId: 'termo-laser',
      source: 'tienda-online',
      clientId: targetClient.id,
      status: 'cotizado',
      items,
      applyVolumeDiscount: true,
      extraDiscountPercent: 0,
      includeIva,
      depositAmount: 0,
      deliveryDate,
      generalNotes: generalNotes || 'Pedido levantado desde la Tienda Online.',
      totals,
      createdAt: nowIso,
      updatedAt: nowIso,
    }

    setStore((prev) => ({
      ...prev,
      clients: isNewClient ? [targetClient, ...prev.clients] : prev.clients,
      orders: [newOrder, ...prev.orders],
    }))
    runCloudSyncTask(async () => {
      const cliRes = await upsertCloudClient(targetClient)
      if (!cliRes.ok) return cliRes
      return upsertCloudOrder(newOrder)
    })
    setSelectedClientId(targetClient.id)
    setCartItems([])
    showToast(`Pedido ${folio} registrado en la carpeta de ${targetClient.name}.`)
    return { order: newOrder, client: targetClient }
  }

  const handleRegisterLead = ({ name, phone, email, service, details }) => {
    const nowIso = new Date().toISOString()
    const cleanPhone = String(phone || '').replace(/\D/g, '')
    const noteLine = `[Web · ${new Date().toLocaleDateString('es-MX')}] Interés en ${service}${details ? `: ${details}` : ''}`

    const existing = store.clients.find((c) => {
      const cDigits = String(c.phone || '').replace(/\D/g, '')
      if (cleanPhone && cDigits && cDigits === cleanPhone) return true
      return c.name.trim().toLowerCase() === name.trim().toLowerCase()
    })

    const savedClient = existing
      ? { ...existing, notes: [existing.notes, noteLine].filter(Boolean).join('\n') }
      : {
          id: createId('cli'),
          name,
          phone,
          email,
          company: '',
          notes: noteLine,
          createdAt: nowIso,
        }

    setStore((prev) => ({
      ...prev,
      clients: existing
        ? prev.clients.map((c) => (c.id === existing.id ? savedClient : c))
        : [savedClient, ...prev.clients],
    }))
    runCloudSyncTask(() => upsertCloudClient(savedClient))
    showToast(`Solicitud de "${name}" guardada en Carpeta de Clientes.`)
  }

  const showToast = (message) => {
    setToast(message)
    window.clearTimeout(window.__laserToastTimer)
    window.__laserToastTimer = window.setTimeout(() => setToast(''), 2800)
  }

  const activeOrdersCount = useMemo(
    () =>
      store.orders.filter((o) => o.status !== 'entregado' && o.status !== 'cancelado').length,
    [store.orders],
  )

  const quoteModalOrder = useMemo(
    () => store.orders.find((o) => o.id === quoteModalOrderId) || null,
    [store.orders, quoteModalOrderId],
  )

  const quoteModalClient = useMemo(
    () =>
      quoteModalOrder
        ? store.clients.find((c) => c.id === quoteModalOrder.clientId) || null
        : null,
    [store.clients, quoteModalOrder],
  )

  const paymentModalOrder = useMemo(
    () => store.orders.find((o) => o.id === paymentModalOrderId) || null,
    [store.orders, paymentModalOrderId],
  )

  const paymentModalClient = useMemo(
    () =>
      paymentModalOrder
        ? store.clients.find((c) => c.id === paymentModalOrder.clientId) || null
        : null,
    [store.clients, paymentModalOrder],
  )

  const handleSaveClient = (clientData) => {
    if (clientData.id) {
      const existing = store.clients.find((c) => c.id === clientData.id)
      const updated = { ...(existing || {}), ...clientData }
      setStore((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === clientData.id ? updated : c)),
      }))
      runCloudSyncTask(() => upsertCloudClient(updated))
      showToast(`Carpeta de "${clientData.name}" actualizada.`)
    } else {
      const created = {
        ...clientData,
        id: createId('cli'),
        createdAt: new Date().toISOString(),
      }
      setStore((prev) => ({
        ...prev,
        clients: [created, ...prev.clients],
      }))
      runCloudSyncTask(() => upsertCloudClient(created))
      setSelectedClientId(created.id)
      setOrderClientPreselect(created.id)
      showToast(`Carpeta creada para "${created.name}".`)
    }
    setClientModalState({ open: false, client: null })
  }

  const handleDeleteClient = (client) => {
    const linkedCount = store.orders.filter((o) => o.clientId === client.id).length
    const confirmMsg =
      linkedCount > 0
        ? `¿Eliminar a "${client.name}"? También se eliminarán sus ${linkedCount} pedido(s) guardados.`
        : `¿Eliminar la carpeta de "${client.name}"?`
    if (!window.confirm(confirmMsg)) return

    setStore((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== client.id),
      orders: prev.orders.filter((o) => o.clientId !== client.id),
    }))
    runCloudSyncTask(() => deleteCloudClient(client.id))
    if (selectedClientId === client.id) {
      setSelectedClientId('')
    }
    showToast(`Carpeta de "${client.name}" eliminada.`)
  }

  const handleStartOrderForClient = (clientId, preferredSection = 'termo-laser') => {
    setEditingOrder(null)
    setPendingProposal360(null)
    setQuoteSection(preferredSection || 'termo-laser')
    setOrderClientPreselect(clientId || selectedClientId || store.clients[0]?.id || '')
    setActiveTab('cotizar')
  }

  const handleCreateOrderWithProposal = (proposalData) => {
    setEditingOrder(null)
    setPendingProposal360(proposalData)
    setQuoteSection('termo-laser')
    setOrderClientPreselect(selectedClientId || store.clients[0]?.id || '')
    setActiveTab('cotizar')
  }

  const handleEditOrder = (order) => {
    setEditingOrder(order)
    setPendingProposal360(null)
    setQuoteSection(isBreakdownOrder(order) ? 'impresion-3d' : 'termo-laser')
    setOrderClientPreselect(order.clientId)
    setActiveTab('cotizar')
  }

  const handleDuplicateOrder = (order) => {
    const nowIso = new Date().toISOString()
    const breakdown = isBreakdownOrder(order)
    const sectionId = order.sectionId || (breakdown ? 'impresion-3d' : 'termo-laser')
    const nextFolio = generateOrderFolio(store.orders, sectionId)
    const duplicatedItems = order.items.map((item) => ({
      ...item,
      id: createId('item'),
    }))
    const projectMeta = order.projectMeta || order.totals?.projectMeta || null
    const paymentLink = order.paymentLink || order.totals?.paymentLink || ''
    const requestedDeposit = Number(order.requestedDeposit ?? order.totals?.requestedDeposit ?? 0) || 0
    const totals = calculateQuoteTotals({
      items: duplicatedItems,
      applyVolumeDiscount: order.applyVolumeDiscount,
      volumeTiers: store.volumeTiers,
      extraDiscountPercent: order.extraDiscountPercent,
      includeIva: order.includeIva,
      depositAmount: 0,
      requestedDeposit,
      projectMeta,
      paymentLink,
    })
    const cloned = {
      ...order,
      id: createId('ord'),
      folio: nextFolio,
      sectionId,
      status: 'cotizado',
      items: duplicatedItems,
      projectMeta,
      paymentLink,
      requestedDeposit,
      depositAmount: 0,
      totals,
      createdAt: nowIso,
      updatedAt: nowIso,
    }
    setEditingOrder(cloned)
    setPendingProposal360(null)
    setQuoteSection(breakdown ? 'impresion-3d' : 'termo-laser')
    setOrderClientPreselect(order.clientId)
    setActiveTab('cotizar')
    showToast(`Pedido duplicado como ${nextFolio}. Ajusta y guarda.`)
  }

  const handleSaveOrder = (orderPayload, openQuoteAfter) => {
    const linkedClient = store.clients.find((c) => c.id === orderPayload.clientId)
    setStore((prev) => {
      const exists = prev.orders.some((o) => o.id === orderPayload.id)
      return {
        ...prev,
        orders: exists
          ? prev.orders.map((o) => (o.id === orderPayload.id ? orderPayload : o))
          : [orderPayload, ...prev.orders],
      }
    })
    runCloudSyncTask(async () => {
      if (linkedClient) await upsertCloudClient(linkedClient)
      return upsertCloudOrder(orderPayload)
    })
    setSelectedClientId(orderPayload.clientId)
    setEditingOrder(null)
    setPendingProposal360(null)
    setActiveTab('clientes')
    showToast(`Pedido ${orderPayload.folio} guardado en la carpeta del cliente.`)
    if (openQuoteAfter) {
      setQuoteModalOrderId(orderPayload.id)
    }
  }

  const handleSaveDeposit = (orderId, newDepositAmount) => {
    const targetOrder = store.orders.find((o) => o.id === orderId)
    let updatedOrder = null
    if (targetOrder) {
      const projectMeta = targetOrder.projectMeta || targetOrder.totals?.projectMeta || null
      const paymentLink = targetOrder.paymentLink || targetOrder.totals?.paymentLink || ''
      const requestedDeposit =
        Number(targetOrder.requestedDeposit ?? targetOrder.totals?.requestedDeposit ?? 0) || 0
      const nextTotals = calculateQuoteTotals({
        items: targetOrder.items,
        applyVolumeDiscount: targetOrder.applyVolumeDiscount,
        volumeTiers: store.volumeTiers,
        extraDiscountPercent: targetOrder.extraDiscountPercent,
        includeIva: targetOrder.includeIva,
        depositAmount: newDepositAmount,
        requestedDeposit,
        projectMeta,
        paymentLink,
      })
      updatedOrder = {
        ...targetOrder,
        projectMeta,
        paymentLink,
        requestedDeposit,
        depositAmount: nextTotals.depositAmount,
        totals: nextTotals,
        updatedAt: new Date().toISOString(),
      }
    }
    setStore((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId && updatedOrder ? updatedOrder : o)),
    }))
    if (updatedOrder) {
      runCloudSyncTask(() => upsertCloudOrder(updatedOrder))
    }
    setPaymentModalOrderId('')
    showToast('Pago / anticipo actualizado.')
  }

  const handleUpdateRequestedDeposit = (orderId, newRequestedDeposit) => {
    const targetOrder = store.orders.find((o) => o.id === orderId)
    if (!targetOrder) return
    const projectMeta = targetOrder.projectMeta || targetOrder.totals?.projectMeta || null
    const paymentLink = targetOrder.paymentLink || targetOrder.totals?.paymentLink || ''
    const cleanReq = Math.max(0, Number(newRequestedDeposit) || 0)
    const nextTotals = calculateQuoteTotals({
      items: targetOrder.items,
      applyVolumeDiscount: targetOrder.applyVolumeDiscount,
      volumeTiers: store.volumeTiers,
      extraDiscountPercent: targetOrder.extraDiscountPercent,
      includeIva: targetOrder.includeIva,
      depositAmount: targetOrder.depositAmount || 0,
      requestedDeposit: cleanReq,
      projectMeta,
      paymentLink,
    })
    const updatedOrder = {
      ...targetOrder,
      projectMeta,
      paymentLink,
      requestedDeposit: nextTotals.requestedDeposit || 0,
      totals: nextTotals,
      updatedAt: new Date().toISOString(),
    }
    setStore((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
    }))
    runCloudSyncTask(() => upsertCloudOrder(updatedOrder))
    showToast(
      cleanReq > 0
        ? `Adelanto solicitado guardado ($${cleanReq.toLocaleString('es-MX')}).`
        : 'Adelanto restablecido al 50% por defecto.',
    )
  }

  const handleDeleteOrder = (order) => {
    if (!window.confirm(`¿Eliminar el pedido ${order.folio}?`)) return
    setStore((prev) => ({
      ...prev,
      orders: prev.orders.filter((o) => o.id !== order.id),
    }))
    runCloudSyncTask(() => deleteCloudOrder(order.id))
    showToast(`Pedido ${order.folio} eliminado.`)
  }

  const handleChangeOrderStatus = (orderId, nextStatus) => {
    const targetOrder = store.orders.find((o) => o.id === orderId)
    const updatedOrder = targetOrder
      ? { ...targetOrder, status: nextStatus, updatedAt: new Date().toISOString() }
      : null
    setStore((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId && updatedOrder ? updatedOrder : o)),
    }))
    if (updatedOrder) {
      runCloudSyncTask(() => upsertCloudOrder(updatedOrder))
    }
  }

  const handleSaveSettings = ({ tumblers, engravingTypes, volumeTiers, business }) => {
    setStore((prev) => ({
      ...prev,
      tumblers,
      engravingTypes,
      volumeTiers,
      business,
    }))
    runCloudSyncTask(() => upsertCloudSettings({ tumblers, engravingTypes, volumeTiers, business }))
    showToast('Catálogo, precios y datos del negocio guardados.')
  }

  const handleResetCatalog = () => {
    if (!window.confirm('¿Restaurar precios y tarifas base de Owala, MEWAY y grabado láser?')) {
      return
    }
    const nextStore = resetCatalogDefaults(store)
    setStore(nextStore)
    runCloudSyncTask(() =>
      upsertCloudSettings({
        business: nextStore.business,
        tumblers: nextStore.tumblers,
        engravingTypes: nextStore.engravingTypes,
        volumeTiers: nextStore.volumeTiers,
      }),
    )
    setCatalogVersion((v) => v + 1)
    showToast('Catálogo restaurado a valores iniciales.')
  }

  const handleImportBackup = (parsed) => {
    if (!parsed || !Array.isArray(parsed.clients) || !Array.isArray(parsed.orders)) {
      window.alert('El archivo JSON no tiene el formato esperado de clientes y pedidos.')
      return
    }
    const merged = { ...store, ...parsed }
    setStore(merged)
    runCloudSyncTask(() => pushFullStoreToCloud(merged))
    setCatalogVersion((v) => v + 1)
    showToast('Respaldo restaurado correctamente.')
  }

  const handleTabClick = (tabId) => {
    if (tabId === 'cotizar' && activeTab !== 'cotizar') {
      setEditingOrder(null)
      setPendingProposal360(null)
      setOrderClientPreselect(selectedClientId || store.clients[0]?.id || '')
    }
    setActiveTab(tabId)
  }

  const getTabBadge = (tabId) => {
    if (tabId === 'clientes') return store.clients.length
    if (tabId === 'pedidos') return activeOrdersCount
    return null
  }

  if (appMode === 'store') {
    return (
      <>
        <StorefrontView
          tumblers={store.tumblers}
          engravingTypes={store.engravingTypes}
          volumeTiers={store.volumeTiers}
          business={store.business}
          cartCount={cartUnitsCount}
          activeOrdersCount={adminSession ? activeOrdersCount : 0}
          onAddToCart={handleAddToCart}
          onOpenCart={() => setCartOpen(true)}
          onOpenAdmin={() => {
            setAppMode('admin')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          onOpenImageLightbox={setLightboxState}
          onRegisterLead={handleRegisterLead}
        />

        <CartDrawer
          open={cartOpen}
          cartItems={cartItems}
          volumeTiers={store.volumeTiers}
          business={store.business}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onSubmitOrder={handleSubmitStorefrontOrder}
        />

        <ImageLightbox
          image={lightboxState?.image}
          title={lightboxState?.title}
          downloadName={lightboxState?.downloadName}
          onClose={() => setLightboxState(null)}
        />

        {toast && (
          <div className="no-print animate-fade-up fixed right-4 bottom-20 z-50 flex items-center gap-3 rounded-2xl border border-amber-400/35 bg-slate-900/95 px-4 py-3 text-xs font-semibold text-amber-100 shadow-2xl backdrop-blur-xl sm:bottom-6 sm:text-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{toast}</span>
            {cartUnitsCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setToast('')
                  setCartOpen(true)
                }}
                className="ml-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-extrabold text-slate-950 transition hover:bg-amber-400"
              >
                Ver carrito ({cartUnitsCount})
              </button>
            )}
          </div>
        )}
      </>
    )
  }

  if (appMode === 'admin' && !adminSession) {
    return (
      <>
        <AdminLoginView
          businessName={store.business?.name || 'Ingeniebros 3D'}
          onSuccess={(session) => {
            setAdminSession(session)
            showToast(`Bienvenido, ${session?.username || 'ingenierojuan'}.`)
          }}
          onBackToStore={() => {
            setAppMode('store')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />

        {toast && (
          <div className="no-print animate-fade-up fixed right-4 bottom-6 z-50 inline-flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-slate-900/95 px-4 py-3 text-sm font-semibold text-amber-200 shadow-2xl backdrop-blur-xl">
            <CheckCircle2 className="h-4 w-4 text-amber-400" />
            <span>{toast}</span>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="min-h-screen pb-24 text-slate-100 lg:pb-10">
      <PwaOfflineBanner isOnline={pwa.isOnline} mode="admin" />
      <PwaUpdateBanner
        updateAvailable={pwa.updateAvailable}
        onUpdate={pwa.applyUpdate}
      />

      {/* Encabezado principal estilo estudio */}
      <header className="no-print safe-pt sticky top-0 z-30 border-b border-white/[0.07] bg-[#070b14]/82 backdrop-blur-xl">
        <div className="page-shell flex items-center justify-between gap-5 py-3.5">
          <div className="flex items-center gap-3.5">
            <BrandLogo className="h-11 w-11 shrink-0 drop-shadow-[0_6px_14px_rgba(245,158,11,0.2)]" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-base font-extrabold tracking-tight text-white">
                  {store.business.name}
                </h1>
                <Badge className="hidden uppercase tracking-wider text-[10px] sm:inline-flex">
                  Termos Láser
                </Badge>
              </div>
              <p className="text-[11px] font-medium text-slate-400">
                Carpeta de clientes · Cotizador · Estudio 360° Acero Plata
              </p>
            </div>
          </div>

          {/* Navegación segmentada shadcn/ui (escritorio) + Acceso Tienda Online */}
          <div className="flex items-center gap-2">
            <TabsList className="hidden lg:inline-flex">
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon
                const active = activeTab === tab.id
                const badge = getTabBadge(tab.id)
                return (
                  <TabsTrigger
                    key={tab.id}
                    active={active}
                    onClick={() => handleTabClick(tab.id)}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.fullLabel}</span>
                    {badge !== null && badge > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          active
                            ? 'bg-slate-950/20 text-slate-950'
                            : 'bg-slate-800/90 text-amber-300'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </TabsTrigger>
                )
              })}
            </TabsList>

            <Button
              variant="outline"
              size="sm"
              onClick={handleManualCloudSync}
              title={
                cloudStatus === 'connected'
                  ? 'Conectado a la base de datos compartida en Supabase (clic para sincronizar)'
                  : cloudStatus === 'syncing'
                    ? 'Sincronizando con Supabase...'
                    : cloudStatus === 'error'
                      ? 'Error sincronizando con Supabase (clic para reintentar)'
                      : 'Guardado local (configura VITE_SUPABASE_URL para sincronizar con Supabase)'
              }
              className="hidden sm:inline-flex"
            >
              {cloudStatus === 'syncing' ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-400" />
              ) : cloudStatus === 'connected' ? (
                <Cloud className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <CloudOff className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span className="hidden xl:inline">
                {cloudStatus === 'connected'
                  ? 'Supabase'
                  : cloudStatus === 'syncing'
                    ? 'Sincronizando'
                    : cloudStatus === 'error'
                      ? 'Reintentar BD'
                      : 'Modo Local'}
              </span>
            </Button>

            {!pwa.isInstalled && (
              <Button
                variant="amberSoft"
                size="sm"
                onClick={pwa.triggerInstall}
                title="Instalar App Ingeniebros 3D en este dispositivo"
                className="inline-flex px-2.5 sm:px-3"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Instalar App</span>
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setAppMode('store')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              title="Ver Tienda Online pública de Ingeniebros 3D"
            >
              <Store className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Ver Tienda</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                clearAdminSession()
                setAdminSession(null)
                showToast('Sesión de administrador cerrada.')
              }}
              title={`Cerrar sesión (${adminSession?.username || 'ingenierojuan'})`}
              className="text-slate-300 hover:bg-rose-500/15 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Salir</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Contenido */}
      <main key={activeTab} className="no-print animate-fade-up page-shell py-6 lg:py-8">
        {activeTab === 'clientes' && (
          <ClientsFolderView
            clients={store.clients}
            orders={store.orders}
            business={store.business}
            selectedClientId={selectedClientId}
            onSelectClient={setSelectedClientId}
            onCreateClient={() => setClientModalState({ open: true, client: null })}
            onEditClient={(client) => setClientModalState({ open: true, client })}
            onDeleteClient={handleDeleteClient}
            onStartOrderForClient={handleStartOrderForClient}
            onEditOrder={handleEditOrder}
            onDuplicateOrder={handleDuplicateOrder}
            onOpenPaymentModal={(order) => setPaymentModalOrderId(order.id)}
            onViewQuote={(order) => setQuoteModalOrderId(order.id)}
            onChangeOrderStatus={handleChangeOrderStatus}
            onOpenImageLightbox={setLightboxState}
          />
        )}

        {activeTab === 'cotizar' && quoteSection === 'impresion-3d' && (
          <BreakdownQuoteBuilder
            key={editingOrder ? editingOrder.id : `new-breakdown-${orderClientPreselect}`}
            clients={store.clients}
            orders={store.orders}
            volumeTiers={store.volumeTiers}
            business={store.business}
            preselectedClientId={orderClientPreselect}
            editingOrder={editingOrder}
            onSelectSection={setQuoteSection}
            onCreateClient={() => setClientModalState({ open: true, client: null })}
            onSaveOrder={handleSaveOrder}
            onCancel={() => {
              setEditingOrder(null)
              setPendingProposal360(null)
              setActiveTab('clientes')
            }}
            onOpenImageLightbox={setLightboxState}
          />
        )}

        {activeTab === 'cotizar' && quoteSection !== 'impresion-3d' && (
          <LaserQuoteBuilder
            key={
              editingOrder
                ? editingOrder.id
                : `new-${orderClientPreselect}-${pendingProposal360 ? '360' : 'std'}`
            }
            clients={store.clients}
            orders={store.orders}
            tumblers={store.tumblers}
            engravingTypes={store.engravingTypes}
            volumeTiers={store.volumeTiers}
            business={store.business}
            preselectedClientId={orderClientPreselect}
            editingOrder={editingOrder}
            initialProposal360={pendingProposal360}
            onSelectSection={setQuoteSection}
            onCreateClient={() => setClientModalState({ open: true, client: null })}
            onSaveOrder={handleSaveOrder}
            onCancel={() => {
              setEditingOrder(null)
              setPendingProposal360(null)
              setActiveTab('clientes')
            }}
          />
        )}

        {activeTab === 'propuesta360' && (
          <Laser360Studio
            mode="page"
            tumblers={store.tumblers}
            onCreateOrderWithProposal={handleCreateOrderWithProposal}
          />
        )}

        {activeTab === 'pedidos' && (
          <OrdersListView
            orders={store.orders}
            clients={store.clients}
            business={store.business}
            onNewOrder={() => handleStartOrderForClient('', 'termo-laser')}
            onNewBreakdownOrder={() => handleStartOrderForClient('', 'impresion-3d')}
            onEditOrder={handleEditOrder}
            onDuplicateOrder={handleDuplicateOrder}
            onOpenPaymentModal={(order) => setPaymentModalOrderId(order.id)}
            onDeleteOrder={handleDeleteOrder}
            onViewQuote={(order) => setQuoteModalOrderId(order.id)}
            onChangeOrderStatus={handleChangeOrderStatus}
            onOpenClientFolder={(cid) => {
              setSelectedClientId(cid)
              setActiveTab('clientes')
            }}
            onOpenImageLightbox={setLightboxState}
          />
        )}

        {activeTab === 'catalogo' && (
          <CatalogSettingsView
            key={catalogVersion}
            tumblers={store.tumblers}
            engravingTypes={store.engravingTypes}
            volumeTiers={store.volumeTiers}
            business={store.business}
            onSaveSettings={handleSaveSettings}
            onResetCatalog={handleResetCatalog}
            onExportBackup={() => exportStoreJson(store)}
            onImportBackup={handleImportBackup}
          />
        )}
      </main>

      {/* Barra de navegación inferior fija en móvil / tablet */}
      <nav className="no-print safe-pb fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#070b14]/94 px-2 pt-1.5 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            const badge = getTabBadge(tab.id)
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabClick(tab.id)}
                className={`relative flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-bold transition ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/25'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="mb-0.5 h-4 w-4" />
                <span className="truncate">{tab.label}</span>
                {badge !== null && badge > 0 && (
                  <span className="absolute top-1 right-2 rounded-full bg-amber-500 px-1 font-mono text-[9px] font-extrabold text-slate-950">
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>

      {/* Modales */}
      <ClientModal
        isOpen={clientModalState.open}
        initialClient={clientModalState.client}
        onClose={() => setClientModalState({ open: false, client: null })}
        onSave={handleSaveClient}
      />

      <QuotePrintModal
        order={quoteModalOrder}
        client={quoteModalClient}
        business={store.business}
        onClose={() => setQuoteModalOrderId('')}
        onUpdateRequestedDeposit={handleUpdateRequestedDeposit}
      />

      <PaymentModal
        order={paymentModalOrder}
        clientName={paymentModalClient?.name || ''}
        onClose={() => setPaymentModalOrderId('')}
        onSaveDeposit={handleSaveDeposit}
      />

      <ImageLightbox
        image={lightboxState?.image}
        title={lightboxState?.title}
        downloadName={lightboxState?.downloadName}
        onClose={() => setLightboxState(null)}
      />

      <PwaMobileInstallBanner
        isInstalled={pwa.isInstalled}
        bannerDismissed={pwa.bannerDismissed}
        canNativeInstall={pwa.canNativeInstall}
        iosDevice={pwa.iosDevice}
        isMobile={pwa.isMobile}
        onInstall={pwa.triggerInstall}
        onDismiss={pwa.dismissBanner}
      />

      <PwaInstallGuideDialog
        open={pwa.guideOpen}
        onClose={() => pwa.setGuideOpen(false)}
        iosDevice={pwa.iosDevice}
        iosSafari={pwa.iosSafari}
      />

      {/* Toast flotante */}
      {toast && (
        <div className="no-print animate-fade-up fixed right-4 bottom-20 z-50 inline-flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-slate-900/95 px-4 py-3 text-sm font-semibold text-amber-200 shadow-2xl backdrop-blur-xl lg:bottom-5">
          <CheckCircle2 className="h-4 w-4 text-amber-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
