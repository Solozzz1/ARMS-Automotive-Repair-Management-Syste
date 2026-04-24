import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { effectiveUiRole } from './rbac'
import { armsFetch } from '../logging/armsFetch'
import type {
  AnalyticsKpiPayload,
  ApiHealth,
  Branch,
  ComplianceGatesPayload,
  CompliancePosturePayload,
  CustomerRow,
  JobCardRow,
  LowStockAlert,
  ModuleStatus,
  PartRow,
  StockRow,
  TransferRow,
  WorkshopDashboard,
} from './types'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

const ARMS_TOKEN_KEY = 'arms_access_token'

function readInitialAccessToken(): string {
  const stored = sessionStorage.getItem(ARMS_TOKEN_KEY) ?? ''
  const envTok = import.meta.env.VITE_ARMS_ACCESS_TOKEN ?? ''
  return stored || envTok
}

function decodeJwtSession(token: string): { userId: string; role: string; branchId: string } | null {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const json = JSON.parse(atob(b64)) as { sub?: string; role?: string; bid?: string }
    if (!json.sub || !json.role || json.bid === undefined) return null
    return { userId: json.sub, role: json.role, branchId: String(json.bid) }
  } catch {
    return null
  }
}

function resolvePreferredBranchId(
  sessionBranchId: string | undefined,
  accessToken: string,
): string {
  const s = sessionBranchId?.trim()
  if (s) return s
  const key = (import.meta.env.VITE_ARMS_API_KEY ?? '').trim()
  if (key && !accessToken.trim()) {
    return (import.meta.env.VITE_ARMS_BRANCH_ID ?? '1').trim()
  }
  return '1'
}

export function useArmsApp() {
  const [apiHealth, setApiHealth] = useState<ApiHealth | 'loading' | 'error'>('loading')
  const [roadmap, setRoadmap] = useState<ModuleStatus[]>([])

  const [accessToken, setAccessToken] = useState(readInitialAccessToken)
  const [sessionUser, setSessionUser] = useState<{
    userId: string
    role: string
    branchId: string
  } | null>(() => decodeJwtSession(readInitialAccessToken()))
  const [loginIdInput, setLoginIdInput] = useState(import.meta.env.VITE_ARMS_LOGIN_ID ?? '')
  const [loginPasswordInput, setLoginPasswordInput] = useState('')
  const [authErr, setAuthErr] = useState<string | null>(null)
  const [authBusy, setAuthBusy] = useState(false)

  const base = useMemo(() => apiBaseUrl.replace(/\/$/, ''), [])

  const persistAccessToken = useCallback((token: string) => {
    setAccessToken(token)
    if (token) sessionStorage.setItem(ARMS_TOKEN_KEY, token)
    else sessionStorage.removeItem(ARMS_TOKEN_KEY)
    const nextSession = token ? decodeJwtSession(token) : null
    setSessionUser(nextSession)
  }, [])

  const authHeaders = useMemo(() => {
    const h: Record<string, string> = {
      'Content-Type': 'application/json',
    }
    const mfaFlag = import.meta.env.VITE_ARMS_MFA_VERIFIED ?? ''
    if (['true', '1', 'yes'].includes(String(mfaFlag).toLowerCase())) {
      h['x-arms-mfa-verified'] = 'true'
    }
    if (accessToken.trim()) {
      h['Authorization'] = `Bearer ${accessToken.trim()}`
      return h
    }
    h['x-arms-api-key'] = import.meta.env.VITE_ARMS_API_KEY ?? ''
    h['x-arms-user-id'] = import.meta.env.VITE_ARMS_USER_ID ?? 'dev-user'
    h['x-arms-role'] = import.meta.env.VITE_ARMS_ROLE ?? 'service_manager'
    h['x-arms-branch-id'] = import.meta.env.VITE_ARMS_BRANCH_ID ?? '1'
    return h
  }, [accessToken])

  const loginWithPassword = useCallback(
    async (loginId: string, password: string) => {
      setAuthErr(null)
      setAuthBusy(true)
      try {
        const res = await armsFetch(`${base}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ loginId, password }),
        })
        if (!res.ok) throw new Error((await res.text()) || String(res.status))
        const data = (await res.json()) as {
          access_token: string
          user: { userId: string; role: string; branchId: string }
        }
        persistAccessToken(data.access_token)
      } catch (e) {
        setAuthErr(e instanceof Error ? e.message : 'Login failed')
        persistAccessToken('')
      } finally {
        setAuthBusy(false)
      }
    },
    [base, persistAccessToken],
  )

  const logout = useCallback(() => {
    setAuthErr(null)
    persistAccessToken('')
  }, [persistAccessToken])

  const autoLoginAttempted = useRef(false)
  useEffect(() => {
    if (autoLoginAttempted.current) return
    if (accessToken) return
    const id = import.meta.env.VITE_ARMS_LOGIN_ID ?? ''
    const pw = import.meta.env.VITE_ARMS_LOGIN_PASSWORD ?? ''
    if (!id || !pw) return
    autoLoginAttempted.current = true
    const timerId = window.setTimeout(() => {
      void loginWithPassword(id, pw)
    }, 0)
    return () => {
      window.clearTimeout(timerId)
    }
  }, [accessToken, loginWithPassword])

  const [branches, setBranches] = useState<Branch[]>([])
  const [intakeMsg, setIntakeMsg] = useState<string | null>(null)
  const [intakeErr, setIntakeErr] = useState<string | null>(null)
  const [searchQ, setSearchQ] = useState('')
  const [searchHits, setSearchHits] = useState<CustomerRow[]>([])

  const [custBranchId, setCustBranchId] = useState(() =>
    resolvePreferredBranchId(sessionUser?.branchId, accessToken),
  )
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')

  const [lastCustomerId, setLastCustomerId] = useState('')
  const [vehBranchId, setVehBranchId] = useState(() =>
    resolvePreferredBranchId(sessionUser?.branchId, accessToken),
  )
  useEffect(() => {
    const nextBranch = resolvePreferredBranchId(sessionUser?.branchId, accessToken)
    const timerId = window.setTimeout(() => {
      setCustBranchId(nextBranch)
      setVehBranchId(nextBranch)
    }, 0)
    return () => {
      window.clearTimeout(timerId)
    }
  }, [sessionUser?.branchId, accessToken])

  const [plate, setPlate] = useState('')
  const [vin, setVin] = useState('')
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')
  const [year, setYear] = useState('')
  const [complaint, setComplaint] = useState('')
  const [jobPriority, setJobPriority] = useState('normal')
  const [jobCardId, setJobCardId] = useState('')
  const [technicianId, setTechnicianId] = useState('tech-1')
  const [bayNumber, setBayNumber] = useState('B1')
  const [jobCardMsg, setJobCardMsg] = useState<string | null>(null)
  const [jobCardErr, setJobCardErr] = useState<string | null>(null)
  const [jobSearchQ, setJobSearchQ] = useState('')
  const [jobSearchHits, setJobSearchHits] = useState<JobCardRow[]>([])
  const [dashboard, setDashboard] = useState<WorkshopDashboard | null>(null)
  const [partNumber, setPartNumber] = useState('')
  const [partName, setPartName] = useState('')
  const [partId, setPartId] = useState('')
  const [stockQty, setStockQty] = useState('0')
  const [reorderLevel, setReorderLevel] = useState('5')
  const [inventoryMsg, setInventoryMsg] = useState<string | null>(null)
  const [inventoryErr, setInventoryErr] = useState<string | null>(null)
  const [parts, setParts] = useState<PartRow[]>([])
  const [stocks, setStocks] = useState<StockRow[]>([])
  const [lowStockAlerts, setLowStockAlerts] = useState<LowStockAlert[]>([])
  const [sourceBranchId, setSourceBranchId] = useState('2')
  const [destinationBranchId, setDestinationBranchId] = useState('1')
  const [transferQty, setTransferQty] = useState('1')
  const [transferId, setTransferId] = useState('')
  const [transfers, setTransfers] = useState<TransferRow[]>([])
  const [billingInvoiceId, setBillingInvoiceId] = useState('')
  const [billingMsg, setBillingMsg] = useState<string | null>(null)
  const [billingErr, setBillingErr] = useState<string | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsKpiPayload | null>(null)
  const [analyticsBranches, setAnalyticsBranches] = useState<
    Array<{ branchCode: string; kpis: AnalyticsKpiPayload['kpis'] }>
  >([])
  const [analyticsMsg, setAnalyticsMsg] = useState<string | null>(null)
  const [analyticsErr, setAnalyticsErr] = useState<string | null>(null)
  const [complianceGates, setComplianceGates] = useState<ComplianceGatesPayload | null>(null)
  const [compliancePosture, setCompliancePosture] = useState<CompliancePosturePayload | null>(null)
  const [complianceMsg, setComplianceMsg] = useState<string | null>(null)
  const [complianceErr, setComplianceErr] = useState<string | null>(null)

  const hasApiKey = Boolean((import.meta.env.VITE_ARMS_API_KEY ?? '').trim())
  const canUseAuthenticatedApi = Boolean(accessToken.trim() || hasApiKey)

  const uiRole = useMemo(
    () => effectiveUiRole(sessionUser?.role, accessToken),
    [sessionUser?.role, accessToken],
  )

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [healthData, roadmapData] = await Promise.all([
          armsFetch(`${base}/api/v1/health`).then((res) => {
            if (!res.ok) throw new Error(String(res.status))
            return res.json() as Promise<ApiHealth>
          }),
          armsFetch(`${base}/api/v1/roadmap/modules`).then((res) => {
            if (!res.ok) throw new Error(String(res.status))
            return res.json() as Promise<ModuleStatus[]>
          }),
        ])
        if (cancelled) return
        setApiHealth(healthData)
        setRoadmap(roadmapData)

        if (canUseAuthenticatedApi) {
          const br = await armsFetch(`${base}/api/v1/branches`, { headers: authHeaders })
          if (cancelled) return
          if (!br.ok) {
            setIntakeErr('Could not load branches. Sign in or set VITE_ARMS_API_KEY to match the backend.')
            return
          }
          setBranches((await br.json()) as Branch[])
        }
      } catch {
        if (!cancelled) setApiHealth('error')
      }
    })()

    return () => {
      cancelled = true
    }
  }, [authHeaders, base, canUseAuthenticatedApi])

  const createCustomer = async () => {
    setIntakeErr(null)
    setIntakeMsg(null)
    try {
      const res = await armsFetch(`${base}/api/v1/customers`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          branchId: Number(custBranchId),
          fullName,
          phone,
          email: email || undefined,
        }),
      })
      if (!res.ok) {
        const t = await res.text()
        throw new Error(t || String(res.status))
      }
      const row = (await res.json()) as { id: number }
      setLastCustomerId(String(row.id))
      setIntakeMsg(`Customer created (id ${row.id}).`)
    } catch (e) {
      setIntakeErr(e instanceof Error ? e.message : 'Create customer failed')
    }
  }

  const createVehicle = async () => {
    setIntakeErr(null)
    setIntakeMsg(null)
    const cid = Number(lastCustomerId)
    if (!Number.isFinite(cid) || cid < 1) {
      setIntakeErr('Set a valid customer id (create a customer first).')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/vehicles`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          customerId: cid,
          branchId: Number(vehBranchId),
          registrationPlate: plate,
          vin: vin || undefined,
          make,
          model,
          year: year ? Number(year) : undefined,
        }),
      })
      if (!res.ok) {
        const t = await res.text()
        throw new Error(t || String(res.status))
      }
      const row = (await res.json()) as { id: number; registrationPlate: string }
      setIntakeMsg(`Vehicle created (id ${row.id}, plate ${row.registrationPlate}).`)
    } catch (e) {
      setIntakeErr(e instanceof Error ? e.message : 'Create vehicle failed')
    }
  }

  const runSearch = async () => {
    setIntakeErr(null)
    setIntakeMsg(null)
    try {
      const q = new URLSearchParams({ q: searchQ })
      const res = await armsFetch(`${base}/api/v1/customers/search?${q}`, {
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(String(res.status))
      const rows = (await res.json()) as CustomerRow[]
      setSearchHits(rows)
      setIntakeMsg(`Search: ${rows.length} match(es).`)
    } catch (e) {
      setIntakeErr(e instanceof Error ? e.message : 'Search failed')
    }
  }

  const createJobCard = async () => {
    setJobCardErr(null)
    setJobCardMsg(null)
    const cid = Number(lastCustomerId)
    if (!Number.isFinite(cid) || cid < 1) {
      setJobCardErr('Provide a valid customer id.')
      return
    }
    try {
      const vehicleRes = await armsFetch(`${base}/api/v1/vehicles/search?${new URLSearchParams({ q: plate })}`, {
        headers: authHeaders,
      })
      if (!vehicleRes.ok) throw new Error(`Vehicle lookup ${vehicleRes.status}`)
      const vehicles = (await vehicleRes.json()) as Array<{ id: number; customerId: number }>
      const matched = vehicles.find((v) => v.customerId === cid)
      if (!matched) throw new Error('No vehicle found for current customer/plate.')

      const res = await armsFetch(`${base}/api/v1/job-cards`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          customerId: cid,
          vehicleId: matched.id,
          branchId: Number(vehBranchId),
          priority: jobPriority,
          complaint,
        }),
      })
      if (!res.ok) throw new Error(await res.text())
      const row = (await res.json()) as JobCardRow
      setJobCardId(String(row.id))
      setJobCardMsg(`Job card created (${row.cardNumber})`)
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Create job card failed')
    }
  }

  const assignJobCard = async () => {
    setJobCardErr(null)
    setJobCardMsg(null)
    try {
      const id = Number(jobCardId)
      const res = await armsFetch(`${base}/api/v1/job-cards/${id}/assign`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ technicianId, bayNumber }),
      })
      if (!res.ok) throw new Error(await res.text())
      const row = (await res.json()) as JobCardRow
      setJobCardMsg(`Assigned ${row.cardNumber} -> ${row.technicianId} @ ${row.bayNumber}`)
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Assign job card failed')
    }
  }

  const startJobCard = async () => {
    setJobCardErr(null)
    setJobCardMsg(null)
    try {
      const id = Number(jobCardId)
      const res = await armsFetch(`${base}/api/v1/job-cards/${id}/transition`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ toStatus: 'in_progress', comment: 'Work started from frontend panel' }),
      })
      if (!res.ok) throw new Error(await res.text())
      const row = (await res.json()) as JobCardRow
      setJobCardMsg(`Job card ${row.cardNumber} moved to ${row.status}`)
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Start job failed')
    }
  }

  const searchJobCards = async () => {
    setJobCardErr(null)
    try {
      const res = await armsFetch(`${base}/api/v1/job-cards/search?${new URLSearchParams({ q: jobSearchQ })}`, {
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(String(res.status))
      setJobSearchHits((await res.json()) as JobCardRow[])
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Job card search failed')
    }
  }

  const loadWorkshopDashboard = async () => {
    setJobCardErr(null)
    try {
      const res = await armsFetch(
        `${base}/api/v1/workshop-ops/dashboard?${new URLSearchParams({ branchId: vehBranchId })}`,
        { headers: authHeaders },
      )
      if (!res.ok) throw new Error(String(res.status))
      setDashboard((await res.json()) as WorkshopDashboard)
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Dashboard load failed')
    }
  }

  const createPart = async () => {
    setInventoryErr(null)
    setInventoryMsg(null)
    try {
      const res = await armsFetch(`${base}/api/v1/inventory-parts/parts`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ partNumber, name: partName }),
      })
      if (!res.ok) throw new Error(await res.text())
      const row = (await res.json()) as PartRow
      setPartId(String(row.id))
      setInventoryMsg(`Part created (${row.partNumber})`)
    } catch (e) {
      setInventoryErr(e instanceof Error ? e.message : 'Create part failed')
    }
  }

  const upsertStock = async () => {
    setInventoryErr(null)
    setInventoryMsg(null)
    const pid = Number(partId)
    if (!Number.isFinite(pid) || pid < 1) {
      setInventoryErr('Set a valid part id.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/inventory-parts/stock`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          branchId: Number(vehBranchId),
          partId: pid,
          quantityOnHand: Number(stockQty),
          reorderLevel: Number(reorderLevel),
        }),
      })
      if (!res.ok) throw new Error(await res.text())
      const row = (await res.json()) as StockRow
      setInventoryMsg(`Stock updated for ${row.part.partNumber}`)
    } catch (e) {
      setInventoryErr(e instanceof Error ? e.message : 'Stock update failed')
    }
  }

  const loadInventory = async () => {
    setInventoryErr(null)
    try {
      const [partsRes, stockRes, alertRes, transfersRes] = await Promise.all([
        armsFetch(`${base}/api/v1/inventory-parts/parts`, { headers: authHeaders }),
        armsFetch(`${base}/api/v1/inventory-parts/stock`, { headers: authHeaders }),
        armsFetch(`${base}/api/v1/inventory-parts/low-stock-alerts`, { headers: authHeaders }),
        armsFetch(`${base}/api/v1/inventory-parts/transfers`, { headers: authHeaders }),
      ])
      if (!partsRes.ok || !stockRes.ok || !alertRes.ok || !transfersRes.ok) {
        throw new Error('Inventory load failed')
      }
      setParts((await partsRes.json()) as PartRow[])
      setStocks((await stockRes.json()) as StockRow[])
      setLowStockAlerts((await alertRes.json()) as LowStockAlert[])
      setTransfers((await transfersRes.json()) as TransferRow[])
    } catch (e) {
      setInventoryErr(e instanceof Error ? e.message : 'Load inventory failed')
    }
  }

  const createTransfer = async () => {
    setInventoryErr(null)
    setInventoryMsg(null)
    const pid = Number(partId)
    if (!Number.isFinite(pid) || pid < 1) {
      setInventoryErr('Set a valid part id.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/inventory-parts/transfers`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          partId: pid,
          sourceBranchId: Number(sourceBranchId),
          destinationBranchId: Number(destinationBranchId),
          quantity: Number(transferQty),
        }),
      })
      if (!res.ok) throw new Error(await res.text())
      const row = (await res.json()) as TransferRow
      setTransferId(String(row.id))
      setInventoryMsg(`Transfer request created (#${row.id})`)
    } catch (e) {
      setInventoryErr(e instanceof Error ? e.message : 'Create transfer failed')
    }
  }

  const transitionTransfer = async (toStatus: 'approved' | 'completed' | 'rejected') => {
    setInventoryErr(null)
    setInventoryMsg(null)
    const id = Number(transferId)
    if (!Number.isFinite(id) || id < 1) {
      setInventoryErr('Set a valid transfer id.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/inventory-parts/transfers/${id}/transition`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ toStatus }),
      })
      if (!res.ok) throw new Error(await res.text())
      const row = (await res.json()) as TransferRow
      setInventoryMsg(`Transfer #${row.id} -> ${row.status}`)
    } catch (e) {
      setInventoryErr(e instanceof Error ? e.message : 'Transition transfer failed')
    }
  }

  const createInvoiceFromJob = async () => {
    setBillingErr(null)
    setBillingMsg(null)
    const jc = Number(jobCardId)
    if (!Number.isFinite(jc) || jc < 1) {
      setBillingErr('Set a completed job card id (from job cards section).')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/billing-warranty/invoices/from-job-card/${jc}`, {
        method: 'POST',
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(await res.text())
      const row = (await res.json()) as { id: number; invoiceNumber: string }
      setBillingInvoiceId(String(row.id))
      setBillingMsg(`Invoice ${row.invoiceNumber} created`)
    } catch (e) {
      setBillingErr(e instanceof Error ? e.message : 'Invoice creation failed')
    }
  }

  const generateWarrantyFromInvoice = async () => {
    setBillingErr(null)
    setBillingMsg(null)
    const inv = Number(billingInvoiceId)
    if (!Number.isFinite(inv) || inv < 1) {
      setBillingErr('Set a valid invoice id (create invoice first).')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/billing-warranty/warranty-packs/from-invoice/${inv}`, {
        method: 'POST',
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(await res.text())
      const row = (await res.json()) as { packageReference: string }
      setBillingMsg(`Warranty pack ${row.packageReference} generated`)
    } catch (e) {
      setBillingErr(e instanceof Error ? e.message : 'Warranty pack failed')
    }
  }

  const loadAnalytics = async () => {
    setAnalyticsErr(null)
    setAnalyticsMsg(null)
    try {
      const [kpiRes, branchRes] = await Promise.all([
        armsFetch(`${base}/api/v1/analytics-reporting/kpis`, { headers: authHeaders }),
        armsFetch(`${base}/api/v1/analytics-reporting/branches`, { headers: authHeaders }),
      ])
      if (!kpiRes.ok || !branchRes.ok) throw new Error('Analytics load failed')
      const kpiPayload = (await kpiRes.json()) as AnalyticsKpiPayload
      const branchPayload = (await branchRes.json()) as Array<{
        branchCode: string
        kpis: AnalyticsKpiPayload['kpis']
      }>
      setAnalytics(kpiPayload)
      setAnalyticsBranches(branchPayload)
      setAnalyticsMsg('Analytics snapshot loaded')
    } catch (e) {
      setAnalyticsErr(e instanceof Error ? e.message : 'Analytics load failed')
    }
  }

  const loadComplianceEvidence = async () => {
    setComplianceErr(null)
    setComplianceMsg(null)
    try {
      const [gatesRes, postureRes] = await Promise.all([
        armsFetch(`${base}/api/v1/compliance/release-gates`, { headers: authHeaders }),
        armsFetch(`${base}/api/v1/compliance/security-posture`, { headers: authHeaders }),
      ])
      if (!gatesRes.ok || !postureRes.ok) throw new Error('Compliance load failed')
      setComplianceGates((await gatesRes.json()) as ComplianceGatesPayload)
      setCompliancePosture((await postureRes.json()) as CompliancePosturePayload)
      setComplianceMsg('Release-gate evidence and security posture loaded')
    } catch (e) {
      setComplianceErr(e instanceof Error ? e.message : 'Compliance load failed')
    }
  }

  return {
    base,
    authHeaders,
    apiHealth,
    roadmap,
    branches,
    hasApiKey: canUseAuthenticatedApi,
    uiRole,
    accessToken,
    sessionUser,
    loginIdInput,
    setLoginIdInput,
    loginPasswordInput,
    setLoginPasswordInput,
    authErr,
    authBusy,
    loginWithPassword,
    logout,
    intakeMsg,
    intakeErr,
    searchQ,
    setSearchQ,
    searchHits,
    custBranchId,
    setCustBranchId,
    fullName,
    setFullName,
    phone,
    setPhone,
    email,
    setEmail,
    lastCustomerId,
    setLastCustomerId,
    vehBranchId,
    setVehBranchId,
    plate,
    setPlate,
    vin,
    setVin,
    make,
    setMake,
    model,
    setModel,
    year,
    setYear,
    complaint,
    setComplaint,
    jobPriority,
    setJobPriority,
    jobCardId,
    setJobCardId,
    technicianId,
    setTechnicianId,
    bayNumber,
    setBayNumber,
    jobCardMsg,
    jobCardErr,
    jobSearchQ,
    setJobSearchQ,
    jobSearchHits,
    dashboard,
    partNumber,
    setPartNumber,
    partName,
    setPartName,
    partId,
    setPartId,
    stockQty,
    setStockQty,
    reorderLevel,
    setReorderLevel,
    inventoryMsg,
    inventoryErr,
    parts,
    stocks,
    lowStockAlerts,
    sourceBranchId,
    setSourceBranchId,
    destinationBranchId,
    setDestinationBranchId,
    transferQty,
    setTransferQty,
    transferId,
    setTransferId,
    transfers,
    billingInvoiceId,
    setBillingInvoiceId,
    billingMsg,
    billingErr,
    analytics,
    analyticsBranches,
    analyticsMsg,
    analyticsErr,
    complianceGates,
    compliancePosture,
    complianceMsg,
    complianceErr,
    createCustomer,
    createVehicle,
    runSearch,
    createJobCard,
    assignJobCard,
    startJobCard,
    searchJobCards,
    loadWorkshopDashboard,
    createPart,
    upsertStock,
    loadInventory,
    createTransfer,
    transitionTransfer,
    createInvoiceFromJob,
    generateWarrantyFromInvoice,
    loadAnalytics,
    loadComplianceEvidence,
  }
}

export type ArmsAppViewModel = ReturnType<typeof useArmsApp>
