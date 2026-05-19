import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ARMS_TOKEN_KEY, getApiBaseUrl } from './constants'
import { loginArms } from './authApi'
import {
  decodeJwtSession,
  readInitialAccessToken,
  resolvePreferredBranchId,
} from './armsSession'
import { errorMessageFromApiResponseBody, errorMessageFromHttpFailure, parsePositiveIntId } from './apiErrors'
import { analyticsKpiQueryPartsSchema } from './validation/analytics'
import {
  billingDocumentFormatSchema,
  transitionWarrantyClaimBodySchema,
} from './validation/billing'
import { loginCredentialsSchema } from './validation/authForms'
import { complianceAuditQuerySchema } from './validation/compliance'
import {
  createCustomerBodySchema,
  customerSearchQuerySchema,
  updateCustomerBodySchema,
} from './validation/customers'
import { formatZodError } from './validation/helpers'
import {
  createPartBodySchema,
  createTransferBodySchema,
  transitionTransferBodySchema,
  upsertStockBodySchema,
} from './validation/inventory'
import {
  addJobCardNoteBodySchema,
  assignJobCardBodySchema,
  createJobCardBodySchema,
  jobCardSearchQuerySchema,
  createJobPartIssueBodySchema,
  transitionJobCardBodySchema,
  workshopSampleLimitSchema,
} from './validation/jobCards'
import { createVehicleBodySchema, updateVehicleBodySchema } from './validation/vehicles'
import { effectiveUiRole } from './rbac'
import { armsFetch } from '../logging/armsFetch'
import { consumeNdjsonStream } from './ndjsonStream'
import type {
  AnalyticsKpiPayload,
  ApiHealth,
  Branch,
  ComplianceAuditEventsPayload,
  ComplianceGatesPayload,
  CompliancePosturePayload,
  CrossBranchProfile,
  CustomerDetailRow,
  CustomerRow,
  InvoiceDetailRow,
  JobCardRow,
  JobPartIssueRow,
  LowStockAlert,
  ModuleStatus,
  PartRow,
  ServiceHistoryResponse,
  StockRow,
  TransferRow,
  WorkshopDashboard,
  WorkshopDirectoryPayload,
} from './types'

function useArmsAppState() {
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

  const base = useMemo(() => getApiBaseUrl(), [])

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
    const legacy = import.meta.env.VITE_ARMS_USE_LEGACY_API_KEY_HEADERS === 'true'
    const apiKey = (import.meta.env.VITE_ARMS_API_KEY ?? '').trim()
    if (legacy && apiKey) {
      h['x-arms-api-key'] = apiKey
      h['x-arms-user-id'] = import.meta.env.VITE_ARMS_USER_ID ?? 'dev-user'
      h['x-arms-role'] = import.meta.env.VITE_ARMS_ROLE ?? 'service_manager'
      h['x-arms-branch-id'] = import.meta.env.VITE_ARMS_BRANCH_ID ?? '1'
      return h
    }
    return h
  }, [accessToken])

  const loginWithPassword = useCallback(
    async (loginId: string, password: string) => {
      setAuthErr(null)
      const parsed = loginCredentialsSchema.safeParse({ loginId, password })
      if (!parsed.success) {
        setAuthErr(formatZodError(parsed.error))
        return
      }
      setAuthBusy(true)
      try {
        const data = await loginArms(parsed.data.loginId, parsed.data.password)
        persistAccessToken(data.access_token)
      } catch (e) {
        setAuthErr(e instanceof Error ? e.message : 'Login failed')
        persistAccessToken('')
      } finally {
        setAuthBusy(false)
      }
    },
    [persistAccessToken],
  )

  const logout = useCallback(() => {
    setAuthErr(null)
    persistAccessToken('')
    if (typeof window !== 'undefined') {
      window.location.hash = '#/login'
    }
  }, [persistAccessToken])

  const autoLoginAttempted = useRef(false)
  useEffect(() => {
    if (import.meta.env.VITE_ARMS_AUTO_LOGIN !== 'true') return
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
  const [profileCustomerId, setProfileCustomerId] = useState('')
  const [crossBranchProfile, setCrossBranchProfile] = useState<CrossBranchProfile | null>(null)
  const [serviceHistory, setServiceHistory] = useState<ServiceHistoryResponse | null>(null)
  const [historyVehicleId, setHistoryVehicleId] = useState('')
  const [customerDetail, setCustomerDetail] = useState<CustomerDetailRow | null>(null)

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
  const [workshopBranchId, setWorkshopBranchId] = useState(() =>
    resolvePreferredBranchId(sessionUser?.branchId, accessToken),
  )
  const [workshopSampleLimit, setWorkshopSampleLimit] = useState('200')
  useEffect(() => {
    const nextBranch = resolvePreferredBranchId(sessionUser?.branchId, accessToken)
    const timerId = window.setTimeout(() => {
      setCustBranchId(nextBranch)
      setVehBranchId(nextBranch)
      setWorkshopBranchId(nextBranch)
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
  const [billedLaborHoursForComplete, setBilledLaborHoursForComplete] = useState('1')
  const [jobPartIssueQty, setJobPartIssueQty] = useState('1')
  const [dashboard, setDashboard] = useState<WorkshopDashboard | null>(null)
  const [workshopDirectory, setWorkshopDirectory] = useState<WorkshopDirectoryPayload | null>(null)
  const [workshopLive, setWorkshopLive] = useState(false)
  const [workshopUpdatedAt, setWorkshopUpdatedAt] = useState<string | null>(null)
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
  const [inventoryLive, setInventoryLive] = useState(false)
  const [sourceBranchId, setSourceBranchId] = useState('2')
  const [destinationBranchId, setDestinationBranchId] = useState('1')
  const [transferQty, setTransferQty] = useState('1')
  const [transferId, setTransferId] = useState('')
  const [transfers, setTransfers] = useState<TransferRow[]>([])
  const [billingInvoiceId, setBillingInvoiceId] = useState('')
  const [billingWarrantyPackId, setBillingWarrantyPackId] = useState('')
  const [billingMsg, setBillingMsg] = useState<string | null>(null)
  const [billingErr, setBillingErr] = useState<string | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsKpiPayload | null>(null)
  const [analyticsBranches, setAnalyticsBranches] = useState<
    Array<{ branchCode: string; kpis: AnalyticsKpiPayload['kpis'] }>
  >([])
  const [analyticsMsg, setAnalyticsMsg] = useState<string | null>(null)
  const [analyticsErr, setAnalyticsErr] = useState<string | null>(null)
  const [analyticsFrom, setAnalyticsFrom] = useState('')
  const [analyticsTo, setAnalyticsTo] = useState('')
  const [analyticsBranchFilter, setAnalyticsBranchFilter] = useState('')
  const [analyticsLive, setAnalyticsLive] = useState(false)
  const [analyticsUpdatedAt, setAnalyticsUpdatedAt] = useState<string | null>(null)
  const [complianceGates, setComplianceGates] = useState<ComplianceGatesPayload | null>(null)
  const [compliancePosture, setCompliancePosture] = useState<CompliancePosturePayload | null>(null)
  const [complianceAudit, setComplianceAudit] = useState<ComplianceAuditEventsPayload | null>(null)
  const [complianceMsg, setComplianceMsg] = useState<string | null>(null)
  const [complianceErr, setComplianceErr] = useState<string | null>(null)
  const [complianceAuditEventType, setComplianceAuditEventType] = useState('')
  const [jobCardDetail, setJobCardDetail] = useState<JobCardRow | null>(null)
  const [jobPartIssues, setJobPartIssues] = useState<JobPartIssueRow[]>([])
  const [jobNoteText, setJobNoteText] = useState('')
  const [invoiceDetail, setInvoiceDetail] = useState<InvoiceDetailRow | null>(null)
  const [warrantyClaimId, setWarrantyClaimId] = useState('')
  const [warrantyClaimStatus, setWarrantyClaimStatus] = useState<string | null>(null)
  const [warrantyClaimRejectionReason, setWarrantyClaimRejectionReason] = useState('')
  const [transferNotes, setTransferNotes] = useState('')
  const [editVehicleId, setEditVehicleId] = useState('')

  const apiKeyEnv = (import.meta.env.VITE_ARMS_API_KEY ?? '').trim()
  const legacyHeaders =
    import.meta.env.VITE_ARMS_USE_LEGACY_API_KEY_HEADERS === 'true'
  const canUseAuthenticatedApi = Boolean(
    accessToken.trim() || (legacyHeaders && Boolean(apiKeyEnv)),
  )

  const uiRole = useMemo(
    () => effectiveUiRole(sessionUser?.role, accessToken),
    [sessionUser?.role, accessToken],
  )

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const healthRes = await armsFetch(`${base}/api/v1/health`)
        if (!healthRes.ok) throw new Error(String(healthRes.status))
        const healthData = (await healthRes.json()) as ApiHealth
        if (cancelled) return
        setApiHealth(healthData)

        const showRoadmap = import.meta.env.VITE_SHOW_MODULE_ROADMAP === 'true'
        if (showRoadmap) {
          try {
            const roadmapRes = await armsFetch(`${base}/api/v1/roadmap/modules`)
            if (cancelled) return
            if (roadmapRes.ok) {
              setRoadmap((await roadmapRes.json()) as ModuleStatus[])
            } else {
              setRoadmap([])
            }
          } catch {
            if (!cancelled) setRoadmap([])
          }
        } else {
          setRoadmap([])
        }

        if (canUseAuthenticatedApi) {
          const br = await armsFetch(`${base}/api/v1/branches`, { headers: authHeaders })
          if (cancelled) return
          if (!br.ok) {
            setIntakeErr(
              'Could not load branches. Check your session or backend API key configuration.',
            )
            return
          }
          const list = (await br.json()) as Branch[]
          if (cancelled) return
          setBranches(list)
          if (list.length > 0) {
            const valid = new Set(list.map((b) => b.id))
            const clamp = (prev: string) => {
              const n = Number(String(prev).trim())
              if (Number.isInteger(n) && n > 0 && valid.has(n)) return String(n)
              return String(list[0].id)
            }
            setCustBranchId((prev) => clamp(prev))
            setVehBranchId((prev) => clamp(prev))
            setWorkshopBranchId((prev) => clamp(prev))
          }
        }
      } catch {
        if (!cancelled) setApiHealth('error')
      }
    })()

    return () => {
      cancelled = true
    }
  }, [authHeaders, base, canUseAuthenticatedApi])

  const workshopDashboardUrl = useMemo(() => {
    const qs = new URLSearchParams()
    const wb = workshopBranchId.trim()
    if (wb) qs.set('branchId', wb)
    const lim = Number(workshopSampleLimit)
    if (Number.isFinite(lim)) {
      qs.set('limit', String(Math.min(1000, Math.max(50, lim))))
    }
    return qs.size > 0
      ? `${base}/api/v1/workshop-ops/dashboard?${qs}`
      : `${base}/api/v1/workshop-ops/dashboard`
  }, [base, workshopBranchId, workshopSampleLimit])

  const workshopDashboardStreamUrl = useMemo(() => {
    const qs = new URLSearchParams()
    const wb = workshopBranchId.trim()
    if (wb) qs.set('branchId', wb)
    const lim = Number(workshopSampleLimit)
    if (Number.isFinite(lim)) {
      qs.set('limit', String(Math.min(1000, Math.max(50, lim))))
    }
    const q = qs.size > 0 ? `?${qs}` : ''
    return `${base}/api/v1/workshop-ops/dashboard/stream${q}`
  }, [base, workshopBranchId, workshopSampleLimit])

  useEffect(() => {
    if (!workshopLive || !canUseAuthenticatedApi) return
    const ac = new AbortController()
    void (async () => {
      try {
        await consumeNdjsonStream(
          workshopDashboardStreamUrl,
          authHeaders,
          ac.signal,
          (raw) => {
            const msg = raw as { type?: string; payload?: WorkshopDashboard }
            if (msg.type === 'dashboard' && msg.payload) {
              setDashboard(msg.payload)
              setWorkshopUpdatedAt(new Date().toISOString())
            }
          },
        )
      } catch {
        /* ignore: abort or transient network while live */
      }
    })()
    return () => {
      ac.abort()
    }
  }, [workshopLive, canUseAuthenticatedApi, workshopDashboardStreamUrl, authHeaders])

  useEffect(() => {
    if (!inventoryLive || !canUseAuthenticatedApi) return
    const tick = () => {
      void (async () => {
        try {
          const [partsRes, stockRes, alertRes, transfersRes] = await Promise.all([
            armsFetch(`${base}/api/v1/inventory-parts/parts`, { headers: authHeaders }),
            armsFetch(`${base}/api/v1/inventory-parts/stock`, { headers: authHeaders }),
            armsFetch(`${base}/api/v1/inventory-parts/low-stock-alerts`, { headers: authHeaders }),
            armsFetch(`${base}/api/v1/inventory-parts/transfers`, { headers: authHeaders }),
          ])
          if (!partsRes.ok || !stockRes.ok || !alertRes.ok || !transfersRes.ok) return
          setParts((await partsRes.json()) as PartRow[])
          setStocks((await stockRes.json()) as StockRow[])
          setLowStockAlerts((await alertRes.json()) as LowStockAlert[])
          setTransfers((await transfersRes.json()) as TransferRow[])
        } catch {
          /* ignore */
        }
      })()
    }
    tick()
    const id = window.setInterval(tick, 25000)
    return () => window.clearInterval(id)
  }, [inventoryLive, canUseAuthenticatedApi, base, authHeaders])

  const createCustomer = async () => {
    setIntakeErr(null)
    setIntakeMsg(null)
    const payload = {
      branchId: Number(custBranchId),
      fullName: fullName.trim(),
      phone: phone.trim(),
      ...(email.trim() ? { email: email.trim() } : {}),
    }
    const parsed = createCustomerBodySchema.safeParse(payload)
    if (!parsed.success) {
      setIntakeErr(formatZodError(parsed.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/customers`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(parsed.data),
      })
      if (!res.ok) {
        const t = await res.text()
        throw new Error(errorMessageFromApiResponseBody(t) || String(res.status))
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
    const cid = parsePositiveIntId(lastCustomerId)
    if (cid === null) {
      setIntakeErr('Set a valid customer id (create a customer first).')
      return
    }
    const yearRaw = year.trim()
    const yearNum = yearRaw ? Number(yearRaw) : undefined
    if (yearRaw !== '' && !Number.isFinite(yearNum)) {
      setIntakeErr('Year must be a valid number.')
      return
    }
    const vehiclePayload = {
      customerId: cid,
      branchId: Number(vehBranchId),
      registrationPlate: plate,
      make,
      model,
      ...(vin.trim() ? { vin: vin.trim() } : {}),
      ...(yearNum !== undefined && Number.isFinite(yearNum) ? { year: yearNum } : {}),
    }
    const vParsed = createVehicleBodySchema.safeParse(vehiclePayload)
    if (!vParsed.success) {
      setIntakeErr(formatZodError(vParsed.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/vehicles`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(vParsed.data),
      })
      if (!res.ok) {
        const t = await res.text()
        throw new Error(errorMessageFromApiResponseBody(t) || String(res.status))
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
    const qParsed = customerSearchQuerySchema.safeParse({ q: searchQ })
    if (!qParsed.success) {
      setIntakeErr(formatZodError(qParsed.error))
      return
    }
    try {
      const q = new URLSearchParams({ q: qParsed.data.q })
      const res = await armsFetch(`${base}/api/v1/customers/search?${q}`, {
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()) || String(res.status))
      const rows = (await res.json()) as CustomerRow[]
      setSearchHits(rows)
      setIntakeMsg(`Search: ${rows.length} match(es).`)
    } catch (e) {
      setIntakeErr(e instanceof Error ? e.message : 'Search failed')
    }
  }

  const loadCrossBranchProfile = async () => {
    setIntakeErr(null)
    setIntakeMsg(null)
    const id = Number(profileCustomerId)
    if (!Number.isFinite(id) || id < 1) {
      setIntakeErr('Enter a valid customer id for profile/history.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/customers/cross-branch/${id}`, {
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      setCrossBranchProfile((await res.json()) as CrossBranchProfile)
      setIntakeMsg(`Cross-branch profile loaded for customer ${id}.`)
    } catch (e) {
      setIntakeErr(e instanceof Error ? e.message : 'Profile load failed')
    }
  }

  const loadCustomerServiceHistory = async () => {
    setIntakeErr(null)
    setIntakeMsg(null)
    const id = Number(profileCustomerId)
    if (!Number.isFinite(id) || id < 1) {
      setIntakeErr('Enter a valid customer id for service history.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/customers/${id}/service-history`, {
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const body = (await res.json()) as ServiceHistoryResponse
      setServiceHistory(body)
      setIntakeMsg(`Service history: ${body.timeline.length} job row(s).`)
    } catch (e) {
      setIntakeErr(e instanceof Error ? e.message : 'Service history failed')
    }
  }

  const loadVehicleServiceHistory = async () => {
    setIntakeErr(null)
    setIntakeMsg(null)
    const vid = Number(historyVehicleId)
    if (!Number.isFinite(vid) || vid < 1) {
      setIntakeErr('Enter a valid vehicle id for vehicle-scoped history.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/vehicles/${vid}/service-history`, {
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const body = (await res.json()) as ServiceHistoryResponse
      setServiceHistory(body)
      setIntakeMsg(`Vehicle service history: ${body.timeline.length} job row(s).`)
    } catch (e) {
      setIntakeErr(e instanceof Error ? e.message : 'Vehicle history failed')
    }
  }

  const loadCustomerDetail = async () => {
    setIntakeErr(null)
    setIntakeMsg(null)
    const id = Number(profileCustomerId)
    if (!Number.isFinite(id) || id < 1) {
      setIntakeErr('Enter a valid customer id to load the full record.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/customers/${id}`, { headers: authHeaders })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as CustomerDetailRow
      setCustomerDetail(row)
      setProfileCustomerId(String(row.id))
      setLastCustomerId(String(row.id))
      setFullName(row.fullName)
      setPhone(row.phone)
      setEmail(row.email ?? '')
      if (row.branch?.id) setCustBranchId(String(row.branch.id))
      const n = row.vehicles?.length ?? 0
      setIntakeMsg(`Customer ${row.id} loaded (${n} vehicle(s)).`)
    } catch (e) {
      setIntakeErr(e instanceof Error ? e.message : 'Customer retrieve failed')
    }
  }

  const selectCustomerFromSearch = (c: CustomerRow) => {
    setProfileCustomerId(String(c.id))
    setLastCustomerId(String(c.id))
    setFullName(c.fullName)
    setPhone(c.phone)
    setEmail('')
    if (c.branch?.id) setCustBranchId(String(c.branch.id))
    setIntakeMsg(`Selected customer ${c.id} — ${c.fullName}`)
    setIntakeErr(null)
  }

  const updateCustomer = async () => {
    setIntakeErr(null)
    setIntakeMsg(null)
    const id = parsePositiveIntId(profileCustomerId)
    if (id === null) {
      setIntakeErr('Enter a valid customer id to update.')
      return
    }
    const body = updateCustomerBodySchema.safeParse({
      branchId: Number(custBranchId),
      fullName: fullName.trim() || undefined,
      phone: phone.trim() || undefined,
      email: email.trim() === '' ? undefined : email.trim(),
    })
    if (!body.success) {
      setIntakeErr(formatZodError(body.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/customers/${id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify(body.data),
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as CustomerDetailRow
      setCustomerDetail(row)
      setIntakeMsg(`Customer ${row.id} updated`)
    } catch (e) {
      setIntakeErr(e instanceof Error ? e.message : 'Customer update failed')
    }
  }

  const loadVehicleForEdit = async () => {
    setIntakeErr(null)
    setIntakeMsg(null)
    const id = parsePositiveIntId(editVehicleId)
    if (id === null) {
      setIntakeErr('Enter a valid vehicle id to load.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/vehicles/${id}`, { headers: authHeaders })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as {
        id: number
        registrationPlate: string
        vin?: string | null
        make: string
        model: string
        year?: number | null
        customerId: number
      }
      setPlate(row.registrationPlate)
      setVin(row.vin ?? '')
      setMake(row.make)
      setModel(row.model)
      setYear(row.year != null ? String(row.year) : '')
      setLastCustomerId(String(row.customerId))
      setIntakeMsg(`Vehicle ${row.id} loaded for edit`)
    } catch (e) {
      setIntakeErr(e instanceof Error ? e.message : 'Vehicle load failed')
    }
  }

  const updateVehicle = async () => {
    setIntakeErr(null)
    setIntakeMsg(null)
    const id = parsePositiveIntId(editVehicleId)
    if (id === null) {
      setIntakeErr('Enter a valid vehicle id to update.')
      return
    }
    const yearNum = year.trim() === '' ? undefined : Number(year)
    const body = updateVehicleBodySchema.safeParse({
      registrationPlate: plate.trim() || undefined,
      vin: vin.trim() === '' ? undefined : vin.trim(),
      make: make.trim() || undefined,
      model: model.trim() || undefined,
      year: yearNum !== undefined && Number.isFinite(yearNum) ? yearNum : undefined,
    })
    if (!body.success) {
      setIntakeErr(formatZodError(body.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/vehicles/${id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify(body.data),
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      setIntakeMsg(`Vehicle ${id} updated`)
    } catch (e) {
      setIntakeErr(e instanceof Error ? e.message : 'Vehicle update failed')
    }
  }

  const hydrateInvoiceDetail = async (invoiceId: number): Promise<boolean> => {
    try {
      const res = await armsFetch(`${base}/api/v1/billing-warranty/invoices/${invoiceId}`, {
        headers: authHeaders,
      })
      if (!res.ok) {
        setBillingErr(errorMessageFromApiResponseBody(await res.text()))
        setInvoiceDetail(null)
        return false
      }
      setInvoiceDetail((await res.json()) as InvoiceDetailRow)
      return true
    } catch (e) {
      setInvoiceDetail(null)
      setBillingErr(e instanceof Error ? e.message : 'Could not load invoice detail')
      return false
    }
  }

  const hydrateWarrantyClaimFromPack = async (packId: number): Promise<boolean> => {
    try {
      const res = await armsFetch(`${base}/api/v1/billing-warranty/warranty-packs/${packId}`, {
        headers: authHeaders,
      })
      if (!res.ok) {
        setBillingErr(errorMessageFromApiResponseBody(await res.text()))
        setWarrantyClaimId('')
        setWarrantyClaimStatus(null)
        return false
      }
      const pack = (await res.json()) as {
        claims?: Array<{ id: number; status: string }>
      }
      const claim = pack.claims?.[0]
      if (claim) {
        setWarrantyClaimId(String(claim.id))
        setWarrantyClaimStatus(claim.status)
      } else {
        setWarrantyClaimId('')
        setWarrantyClaimStatus(null)
      }
      return true
    } catch (e) {
      setWarrantyClaimId('')
      setWarrantyClaimStatus(null)
      setBillingErr(e instanceof Error ? e.message : 'Could not load warranty pack')
      return false
    }
  }

  const createJobCard = async () => {
    setJobCardErr(null)
    setJobCardMsg(null)
    const cid = parsePositiveIntId(lastCustomerId)
    if (cid === null) {
      setJobCardErr('Provide a valid customer id.')
      return
    }
    const plateQ = customerSearchQuerySchema.safeParse({ q: plate })
    if (!plateQ.success) {
      setJobCardErr(formatZodError(plateQ.error))
      return
    }
    try {
      const vehicleRes = await armsFetch(
        `${base}/api/v1/vehicles/search?${new URLSearchParams({ q: plateQ.data.q })}`,
        {
          headers: authHeaders,
        },
      )
      if (!vehicleRes.ok) throw new Error(`Vehicle lookup ${vehicleRes.status}`)
      const vehicles = (await vehicleRes.json()) as Array<{ id: number; customerId: number }>
      const matched = vehicles.find((v) => v.customerId === cid)
      if (!matched) throw new Error('No vehicle found for current customer/plate.')

      const jobBody = {
        customerId: cid,
        vehicleId: matched.id,
        branchId: Number(vehBranchId),
        priority: jobPriority,
        complaint,
      }
      const jb = createJobCardBodySchema.safeParse(jobBody)
      if (!jb.success) {
        setJobCardErr(formatZodError(jb.error))
        return
      }

      const res = await armsFetch(`${base}/api/v1/job-cards`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(jb.data),
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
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
    const id = parsePositiveIntId(jobCardId)
    if (id === null) {
      setJobCardErr('Enter a valid job card id (from search results or after creating a card).')
      return
    }
    const assignParsed = assignJobCardBodySchema.safeParse({ technicianId, bayNumber })
    if (!assignParsed.success) {
      setJobCardErr(formatZodError(assignParsed.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/job-cards/${id}/assign`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(assignParsed.data),
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as JobCardRow
      setJobCardMsg(`Assigned ${row.cardNumber} -> ${row.technicianId} @ ${row.bayNumber}`)
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Assign job card failed')
    }
  }

  const startJobCard = async () => {
    await transitionJobCardStatus('in_progress', {
      comment: 'Work started from frontend panel',
    })
  }

  const moveJobCardToQcPending = async () => {
    await transitionJobCardStatus('qc_pending', {
      comment: 'Moved to QC from frontend panel',
    })
  }

  const completeJobCard = async () => {
    const laborRaw = billedLaborHoursForComplete.trim()
    const labor =
      laborRaw === ''
        ? undefined
        : Number(laborRaw)
    if (laborRaw !== '' && (!Number.isFinite(labor) || labor! < 0)) {
      setJobCardErr('Billable labor hours must be a non-negative number.')
      return
    }
    await transitionJobCardStatus('completed', {
      comment: 'Job completed from frontend panel',
      billedLaborHours: labor,
    })
  }

  const holdJobCard = async () => {
    await transitionJobCardStatus('on_hold', { comment: 'Job placed on hold from frontend panel' })
  }

  const cancelJobCard = async () => {
    if (!window.confirm('Cancel this job card? This cannot be undone through the UI.')) return
    await transitionJobCardStatus('cancelled', { comment: 'Job cancelled from frontend panel' })
  }

  const transitionJobCardStatus = async (
    toStatus:
      | 'in_progress'
      | 'qc_pending'
      | 'completed'
      | 'on_hold'
      | 'cancelled'
      | 'assigned'
      | 'open',
    extras?: { comment?: string; billedLaborHours?: number },
  ) => {
    setJobCardErr(null)
    setJobCardMsg(null)
    const id = parsePositiveIntId(jobCardId)
    if (id === null) {
      setJobCardErr('Enter a valid job card id (from search results or after creating a card).')
      return
    }
    const transitionParsed = transitionJobCardBodySchema.safeParse({
      toStatus,
      comment: extras?.comment,
      billedLaborHours: extras?.billedLaborHours,
    })
    if (!transitionParsed.success) {
      setJobCardErr(formatZodError(transitionParsed.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/job-cards/${id}/transition`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(transitionParsed.data),
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as JobCardRow
      setJobCardDetail(row)
      setJobCardMsg(`Job card ${row.cardNumber} moved to ${row.status}`)
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Job status update failed')
    }
  }

  const loadJobCardDetail = async () => {
    setJobCardErr(null)
    setJobCardMsg(null)
    const id = parsePositiveIntId(jobCardId)
    if (id === null) {
      setJobCardErr('Enter a valid job card id.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/job-cards/${id}`, { headers: authHeaders })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as JobCardRow
      setJobCardDetail(row)
      setJobCardMsg(`Loaded job ${row.cardNumber ?? row.id} — status ${row.status}`)
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Load job card failed')
    }
  }

  const loadJobPartIssues = async () => {
    setJobCardErr(null)
    const id = parsePositiveIntId(jobCardId)
    if (id === null) {
      setJobCardErr('Enter a valid job card id.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/job-cards/${id}/part-issues`, { headers: authHeaders })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      setJobPartIssues((await res.json()) as JobPartIssueRow[])
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Load part issues failed')
    }
  }

  const addJobCardNote = async () => {
    setJobCardErr(null)
    setJobCardMsg(null)
    const id = parsePositiveIntId(jobCardId)
    if (id === null) {
      setJobCardErr('Enter a valid job card id.')
      return
    }
    const parsed = addJobCardNoteBodySchema.safeParse({ note: jobNoteText })
    if (!parsed.success) {
      setJobCardErr(formatZodError(parsed.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/job-cards/${id}/notes`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(parsed.data),
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      setJobNoteText('')
      setJobCardMsg('Note added to job card')
      await loadJobCardDetail()
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Add note failed')
    }
  }

  const selectJobCardFromSearch = (id: number) => {
    setJobCardId(String(id))
    setJobCardMsg(`Selected job card id ${id}`)
    setJobCardErr(null)
  }

  const issuePartToJob = async () => {
    setJobCardErr(null)
    setJobCardMsg(null)
    const jc = parsePositiveIntId(jobCardId)
    if (jc === null) {
      setJobCardErr('Enter a valid job card id before issuing parts.')
      return
    }
    const pid = parsePositiveIntId(partId)
    if (pid === null) {
      setJobCardErr('Enter a valid part id (from inventory).')
      return
    }
    const body = createJobPartIssueBodySchema.safeParse({
      partId: pid,
      quantity: jobPartIssueQty,
    })
    if (!body.success) {
      setJobCardErr(formatZodError(body.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/job-cards/${jc}/part-issues`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(body.data),
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      setJobCardMsg(`Issued ${body.data.quantity} unit(s) of part #${pid} to job ${jc}`)
      await loadJobPartIssues()
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Issue part to job failed')
    }
  }

  const searchJobCards = async () => {
    setJobCardErr(null)
    const jq = jobCardSearchQuerySchema.safeParse({ q: jobSearchQ })
    if (!jq.success) {
      setJobCardErr(formatZodError(jq.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/job-cards/search?${new URLSearchParams({ q: jq.data.q })}`, {
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()) || String(res.status))
      setJobSearchHits((await res.json()) as JobCardRow[])
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Job card search failed')
    }
  }

  const loadWorkshopDashboard = async () => {
    setJobCardErr(null)
    const lim = Number(workshopSampleLimit)
    if (!Number.isFinite(lim)) {
      setJobCardErr('Job sample limit must be a number between 50 and 1000.')
      return
    }
    const limChk = workshopSampleLimitSchema.safeParse(lim)
    if (!limChk.success) {
      setJobCardErr(formatZodError(limChk.error))
      return
    }
    try {
      const res = await armsFetch(workshopDashboardUrl, { headers: authHeaders })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()) || String(res.status))
      setDashboard((await res.json()) as WorkshopDashboard)
      setWorkshopUpdatedAt(new Date().toISOString())
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Dashboard load failed')
    }
  }

  const loadWorkshopDirectory = async () => {
    setJobCardErr(null)
    const lim = Number(workshopSampleLimit)
    if (!Number.isFinite(lim)) {
      setJobCardErr('Job sample limit must be a number between 50 and 1000.')
      return
    }
    const limChk = workshopSampleLimitSchema.safeParse(lim)
    if (!limChk.success) {
      setJobCardErr(formatZodError(limChk.error))
      return
    }
    try {
      const qs = new URLSearchParams({
        branchId: workshopBranchId,
        limit: String(limChk.data),
      })
      const res = await armsFetch(`${base}/api/v1/workshop-ops/directory?${qs}`, { headers: authHeaders })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()) || String(res.status))
      setWorkshopDirectory((await res.json()) as WorkshopDirectoryPayload)
      setJobCardMsg('Workshop directory loaded (technicians and bays)')
    } catch (e) {
      setJobCardErr(e instanceof Error ? e.message : 'Workshop directory load failed')
    }
  }

  const createPart = async () => {
    setInventoryErr(null)
    setInventoryMsg(null)
    const partParsed = createPartBodySchema.safeParse({
      partNumber,
      name: partName,
    })
    if (!partParsed.success) {
      setInventoryErr(formatZodError(partParsed.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/inventory-parts/parts`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(partParsed.data),
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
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
    const stockParsed = upsertStockBodySchema.safeParse({
      branchId: Number(vehBranchId),
      partId: pid,
      quantityOnHand: Number(stockQty),
      reorderLevel: Number(reorderLevel),
    })
    if (!stockParsed.success) {
      setInventoryErr(formatZodError(stockParsed.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/inventory-parts/stock`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(stockParsed.data),
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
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

  const sendLowStockDigestEmail = async () => {
    setInventoryErr(null)
    setInventoryMsg(null)
    try {
      const res = await armsFetch(`${base}/api/v1/inventory-parts/low-stock-alerts/notify-email`, {
        method: 'POST',
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      setInventoryMsg((await res.json())?.sent ? 'Low-stock digest email request accepted.' : 'Request completed.')
    } catch (e) {
      setInventoryErr(e instanceof Error ? e.message : 'Low-stock email failed')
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
    const notesTrim = transferNotes.trim()
    const xferParsed = createTransferBodySchema.safeParse({
      partId: pid,
      sourceBranchId: Number(sourceBranchId),
      destinationBranchId: Number(destinationBranchId),
      quantity: Number(transferQty),
      ...(notesTrim !== '' ? { notes: notesTrim } : {}),
    })
    if (!xferParsed.success) {
      setInventoryErr(formatZodError(xferParsed.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/inventory-parts/transfers`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(xferParsed.data),
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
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
    const notesTrim = transferNotes.trim()
    const tr = transitionTransferBodySchema.safeParse({
      toStatus,
      ...(notesTrim !== '' ? { notes: notesTrim } : {}),
    })
    if (!tr.success) {
      setInventoryErr(formatZodError(tr.error))
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/inventory-parts/transfers/${id}/transition`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(tr.data),
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as TransferRow
      setInventoryMsg(`Transfer #${row.id} -> ${row.status}`)
    } catch (e) {
      setInventoryErr(e instanceof Error ? e.message : 'Transition transfer failed')
    }
  }

  const createInvoiceFromJob = async () => {
    setBillingErr(null)
    setBillingMsg(null)
    const jc = parsePositiveIntId(jobCardId)
    if (jc === null) {
      setBillingErr(
        'Enter the numeric job card id from Job Cards & Workshop (not the card number like ARMS-JC-000001).',
      )
      return
    }
    if (!canUseAuthenticatedApi) {
      setBillingErr('Sign in again — billing actions need a valid session or API credentials.')
      return
    }
    try {
      const jobRes = await armsFetch(`${base}/api/v1/job-cards/${jc}`, { headers: authHeaders })
      if (!jobRes.ok) {
        throw new Error(errorMessageFromApiResponseBody(await jobRes.text()))
      }
      const job = (await jobRes.json()) as { status?: string }
      if (job.status !== 'completed') {
        setBillingErr(
          `Job card #${jc} is "${job.status ?? 'unknown'}". Mark it completed in Job Cards & Workshop before billing.`,
        )
        return
      }
      const res = await armsFetch(`${base}/api/v1/billing-warranty/invoices/from-job-card/${jc}`, {
        method: 'POST',
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as { id: number; invoiceNumber: string }
      setBillingInvoiceId(String(row.id))
      setBillingMsg(`Invoice ${row.invoiceNumber} created`)
      await hydrateInvoiceDetail(row.id)
      try {
        const loadRes = await armsFetch(
          `${base}/api/v1/billing-warranty/warranty-packs/by-invoice/${row.id}`,
          { headers: authHeaders },
        )
        if (loadRes.ok) {
          const pack = (await loadRes.json()) as { id: number } | null
          if (pack?.id) {
            setBillingWarrantyPackId(String(pack.id))
            await hydrateWarrantyClaimFromPack(pack.id)
          }
        }
      } catch {
        /* optional hydrate */
      }
    } catch (e) {
      setBillingErr(e instanceof Error ? e.message : 'Invoice creation failed')
    }
  }

  const generateWarrantyFromInvoice = async () => {
    setBillingErr(null)
    setBillingMsg(null)
    const inv = parsePositiveIntId(billingInvoiceId)
    if (inv === null) {
      setBillingErr('Set a valid invoice id (create invoice first).')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/billing-warranty/warranty-packs/from-invoice/${inv}`, {
        method: 'POST',
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as { id: number; packageReference: string }
      setBillingWarrantyPackId(String(row.id))
      setBillingMsg(`Warranty pack ${row.packageReference} generated`)
      await hydrateWarrantyClaimFromPack(row.id)
    } catch (e) {
      setBillingErr(e instanceof Error ? e.message : 'Warranty pack failed')
    }
  }

  const loadInvoiceDetail = async () => {
    setBillingErr(null)
    setBillingMsg(null)
    const inv = parsePositiveIntId(billingInvoiceId)
    if (inv === null) {
      setBillingErr('Set a valid invoice id first.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/billing-warranty/invoices/${inv}`, {
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as InvoiceDetailRow
      setInvoiceDetail(row)
      setBillingMsg(`Loaded ${row.invoiceNumber} (${row.status})`)
    } catch (e) {
      setBillingErr(e instanceof Error ? e.message : 'Load invoice detail failed')
    }
  }

  const createWarrantyClaim = async () => {
    setBillingErr(null)
    setBillingMsg(null)
    const packId = parsePositiveIntId(billingWarrantyPackId)
    if (packId === null) {
      setBillingErr('Set a valid warranty pack id first.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/billing-warranty/warranty-packs/${packId}/claims`, {
        method: 'POST',
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const claim = (await res.json()) as { id: number; status: string }
      setWarrantyClaimId(String(claim.id))
      setWarrantyClaimStatus(claim.status)
      setBillingMsg(`Warranty claim #${claim.id} created (${claim.status})`)
    } catch (e) {
      setBillingErr(e instanceof Error ? e.message : 'Create warranty claim failed')
    }
  }

  const transitionWarrantyClaim = async (
    toStatus: 'under_review' | 'approved' | 'rejected' | 'withdrawn',
  ) => {
    setBillingErr(null)
    setBillingMsg(null)
    const claimId = parsePositiveIntId(warrantyClaimId)
    if (claimId === null) {
      setBillingErr('Set a valid warranty claim id first.')
      return
    }
    const parsed = transitionWarrantyClaimBodySchema.safeParse({
      toStatus,
      rejectionReason:
        toStatus === 'rejected' ? warrantyClaimRejectionReason : undefined,
    })
    if (!parsed.success) {
      setBillingErr(formatZodError(parsed.error))
      return
    }
    try {
      const res = await armsFetch(
        `${base}/api/v1/billing-warranty/warranty-claims/${claimId}/transition`,
        {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify(parsed.data),
        },
      )
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const claim = (await res.json()) as { id: number; status: string }
      setWarrantyClaimStatus(claim.status)
      setBillingMsg(`Warranty claim #${claim.id} → ${claim.status}`)
    } catch (e) {
      setBillingErr(e instanceof Error ? e.message : 'Warranty claim transition failed')
    }
  }

  const loadBillingFromJob = async () => {
    setBillingErr(null)
    setBillingMsg(null)
    const jc = parsePositiveIntId(jobCardId)
    if (jc === null) {
      setBillingErr('Set a job card id (same field as job workshop).')
      return
    }
    try {
      const invRes = await armsFetch(`${base}/api/v1/billing-warranty/invoices/by-job-card/${jc}`, {
        headers: authHeaders,
      })
      if (!invRes.ok) {
        throw new Error(errorMessageFromApiResponseBody(await invRes.text()))
      }
      const invRaw = (await invRes.json()) as { id?: number; invoiceNumber?: string; status?: string } | null
      const inv =
        invRaw != null && typeof invRaw.id === 'number' && invRaw.id > 0
          ? (invRaw as { id: number; invoiceNumber: string; status?: string })
          : null
      if (inv == null) {
        setBillingInvoiceId('')
        setBillingWarrantyPackId('')
        setWarrantyClaimId('')
        setWarrantyClaimStatus(null)
        setInvoiceDetail(null)
        setBillingMsg('No invoice exists for this job card yet.')
        return
      }
      setBillingInvoiceId(String(inv.id))
      setBillingWarrantyPackId('')
      setWarrantyClaimId('')
      setWarrantyClaimStatus(null)
      await hydrateInvoiceDetail(inv.id)
      const warRes = await armsFetch(
        `${base}/api/v1/billing-warranty/warranty-packs/by-invoice/${inv.id}`,
        { headers: authHeaders },
      )
      if (warRes.ok) {
        const pack = (await warRes.json()) as { id: number } | null
        if (pack?.id) {
          setBillingWarrantyPackId(String(pack.id))
          await hydrateWarrantyClaimFromPack(pack.id)
        }
      } else if (warRes.status !== 404) {
        setBillingErr(errorMessageFromApiResponseBody(await warRes.text()))
      }
      setBillingMsg(`Loaded ${inv.invoiceNumber}${inv.status ? ` (${inv.status})` : ''}`)
    } catch (e) {
      setBillingErr(e instanceof Error ? e.message : 'Load billing context failed')
    }
  }

  const approveInvoice = async () => {
    setBillingErr(null)
    setBillingMsg(null)
    const inv = parsePositiveIntId(billingInvoiceId)
    if (inv === null) {
      setBillingErr('Set a valid invoice id first.')
      return
    }
    try {
      const res = await armsFetch(`${base}/api/v1/billing-warranty/invoices/${inv}/approve`, {
        method: 'POST',
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as { invoiceNumber: string; status: string }
      setBillingMsg(`Invoice ${row.invoiceNumber} marked ${row.status}`)
      const ok = await hydrateInvoiceDetail(inv)
      if (!ok) {
        setBillingMsg(
          `Invoice ${row.invoiceNumber} marked ${row.status}. Detail panel could not be refreshed — use Load invoice detail.`,
        )
      }
    } catch (e) {
      setBillingErr(e instanceof Error ? e.message : 'Approve invoice failed')
    }
  }

  const voidInvoice = async () => {
    setBillingErr(null)
    setBillingMsg(null)
    const inv = parsePositiveIntId(billingInvoiceId)
    if (inv === null) {
      setBillingErr('Set a valid invoice id first.')
      return
    }
    const confirmed = window.confirm(
      'Void this invoice? Use this only for corrections. You can create a new invoice for the same job card after voiding.',
    )
    if (!confirmed) return
    try {
      const res = await armsFetch(`${base}/api/v1/billing-warranty/invoices/${inv}/void`, {
        method: 'POST',
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const row = (await res.json()) as { invoiceNumber: string; status: string }
      setBillingMsg(`Invoice ${row.invoiceNumber} marked ${row.status}`)
      setBillingWarrantyPackId('')
      setWarrantyClaimId('')
      setWarrantyClaimStatus(null)
      await hydrateInvoiceDetail(inv)
    } catch (e) {
      setBillingErr(e instanceof Error ? e.message : 'Void invoice failed')
    }
  }

  const analyticsKpiStreamUrl = useMemo(() => {
    const kpiQs = new URLSearchParams()
    const b = analyticsBranchFilter.trim()
    if (b) kpiQs.set('branchId', b)
    const f = analyticsFrom.trim()
    if (f) kpiQs.set('from', f)
    const t = analyticsTo.trim()
    if (t) kpiQs.set('to', t)
    kpiQs.set('limit', '1000')
    return `${base}/api/v1/analytics-reporting/kpis/stream?${kpiQs}`
  }, [base, analyticsBranchFilter, analyticsFrom, analyticsTo])

  const loadAnalytics = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) {
        setAnalyticsErr(null)
        setAnalyticsMsg(null)
      }
      const ap = analyticsKpiQueryPartsSchema.safeParse({
        branchId: analyticsBranchFilter.trim() || undefined,
        from: analyticsFrom.trim() || undefined,
        to: analyticsTo.trim() || undefined,
        limit: 1000,
      })
      if (!ap.success) {
        if (!opts?.silent) setAnalyticsErr(formatZodError(ap.error))
        return
      }
      try {
        const kpiQs = new URLSearchParams()
        const b = analyticsBranchFilter.trim()
        if (b) kpiQs.set('branchId', b)
        const f = analyticsFrom.trim()
        if (f) kpiQs.set('from', f)
        const t = analyticsTo.trim()
        if (t) kpiQs.set('to', t)
        kpiQs.set('limit', '1000')
        const kpiUrl = `${base}/api/v1/analytics-reporting/kpis?${kpiQs}`
        const [kpiRes, branchRes] = await Promise.all([
          armsFetch(kpiUrl, { headers: authHeaders }),
          armsFetch(`${base}/api/v1/analytics-reporting/branches`, { headers: authHeaders }),
        ])
        if (!kpiRes.ok) {
          const bodyText = await kpiRes.text()
          throw new Error(`KPI snapshot: ${errorMessageFromHttpFailure(kpiRes.status, bodyText)}`)
        }
        if (!branchRes.ok) {
          const bodyText = await branchRes.text()
          throw new Error(`Branch comparison: ${errorMessageFromHttpFailure(branchRes.status, bodyText)}`)
        }
        const kpiPayload = (await kpiRes.json()) as AnalyticsKpiPayload
        const branchPayload = (await branchRes.json()) as Array<{
          branchCode: string
          kpis: AnalyticsKpiPayload['kpis']
        }>
        setAnalytics(kpiPayload)
        setAnalyticsBranches(branchPayload)
        setAnalyticsUpdatedAt(new Date().toISOString())
        if (!opts?.silent) {
          setAnalyticsMsg('Analytics snapshot loaded')
        }
      } catch (e) {
        if (!opts?.silent) {
          setAnalyticsErr(e instanceof Error ? e.message : 'Analytics load failed')
        }
      }
    },
    [base, authHeaders, analyticsBranchFilter, analyticsFrom, analyticsTo],
  )

  const downloadAnalyticsKpiCsv = async () => {
    setAnalyticsErr(null)
    setAnalyticsMsg(null)
    const ap = analyticsKpiQueryPartsSchema.safeParse({
      branchId: analyticsBranchFilter.trim() || undefined,
      from: analyticsFrom.trim() || undefined,
      to: analyticsTo.trim() || undefined,
      limit: 1000,
    })
    if (!ap.success) {
      setAnalyticsErr(formatZodError(ap.error))
      return
    }
    try {
      const kpiQs = new URLSearchParams()
      const b = analyticsBranchFilter.trim()
      if (b) kpiQs.set('branchId', b)
      const f = analyticsFrom.trim()
      if (f) kpiQs.set('from', f)
      const t = analyticsTo.trim()
      if (t) kpiQs.set('to', t)
      kpiQs.set('limit', '1000')
      kpiQs.set('format', 'csv')
      const res = await armsFetch(`${base}/api/v1/analytics-reporting/kpis?${kpiQs}`, { headers: authHeaders })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'arms-kpis-snapshot.csv'
      a.rel = 'noopener'
      a.click()
      URL.revokeObjectURL(url)
      setAnalyticsMsg('KPI snapshot CSV downloaded')
    } catch (e) {
      setAnalyticsErr(e instanceof Error ? e.message : 'CSV export failed')
    }
  }

  const financeExportQueryString = () => {
    const kpiQs = new URLSearchParams()
    const b = analyticsBranchFilter.trim()
    if (b) kpiQs.set('branchId', b)
    const f = analyticsFrom.trim()
    if (f) kpiQs.set('from', f)
    const t = analyticsTo.trim()
    if (t) kpiQs.set('to', t)
    kpiQs.set('limit', '2000')
    return kpiQs.toString()
  }

  const downloadAnalyticsInvoiceRegisterCsv = async () => {
    setAnalyticsErr(null)
    setAnalyticsMsg(null)
    const ap = analyticsKpiQueryPartsSchema.safeParse({
      branchId: analyticsBranchFilter.trim() || undefined,
      from: analyticsFrom.trim() || undefined,
      to: analyticsTo.trim() || undefined,
      limit: 2000,
    })
    if (!ap.success) {
      setAnalyticsErr(formatZodError(ap.error))
      return
    }
    try {
      const res = await armsFetch(
        `${base}/api/v1/analytics-reporting/finance/invoices-register.csv?${financeExportQueryString()}`,
        { headers: authHeaders },
      )
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'arms-invoice-register.csv'
      a.rel = 'noopener'
      a.click()
      URL.revokeObjectURL(url)
      setAnalyticsMsg('Invoice register CSV downloaded')
    } catch (e) {
      setAnalyticsErr(e instanceof Error ? e.message : 'Invoice register export failed')
    }
  }

  const downloadAnalyticsRevenueSummaryCsv = async () => {
    setAnalyticsErr(null)
    setAnalyticsMsg(null)
    const ap = analyticsKpiQueryPartsSchema.safeParse({
      branchId: analyticsBranchFilter.trim() || undefined,
      from: analyticsFrom.trim() || undefined,
      to: analyticsTo.trim() || undefined,
      limit: 2000,
    })
    if (!ap.success) {
      setAnalyticsErr(formatZodError(ap.error))
      return
    }
    try {
      const res = await armsFetch(
        `${base}/api/v1/analytics-reporting/finance/revenue-summary.csv?${financeExportQueryString()}`,
        { headers: authHeaders },
      )
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'arms-revenue-summary.csv'
      a.rel = 'noopener'
      a.click()
      URL.revokeObjectURL(url)
      setAnalyticsMsg('Revenue summary CSV downloaded')
    } catch (e) {
      setAnalyticsErr(e instanceof Error ? e.message : 'Revenue summary export failed')
    }
  }

  useEffect(() => {
    if (!analyticsLive || !canUseAuthenticatedApi) return
    const ac = new AbortController()
    void (async () => {
      try {
        await consumeNdjsonStream(
          analyticsKpiStreamUrl,
          authHeaders,
          ac.signal,
          (raw) => {
            const msg = raw as { type?: string; payload?: AnalyticsKpiPayload }
            if (msg.type === 'analytics' && msg.payload) {
              setAnalytics(msg.payload)
              setAnalyticsUpdatedAt(new Date().toISOString())
            }
          },
        )
      } catch {
        /* ignore: abort or transient network while live */
      }
    })()
    return () => {
      ac.abort()
    }
  }, [analyticsLive, canUseAuthenticatedApi, analyticsKpiStreamUrl, authHeaders])

  useEffect(() => {
    if (!analyticsLive || !canUseAuthenticatedApi) return
    const refreshBranches = () => {
      void armsFetch(`${base}/api/v1/analytics-reporting/branches`, { headers: authHeaders })
        .then(async (res) => {
          if (!res.ok) return
          const branchPayload = (await res.json()) as Array<{
            branchCode: string
            kpis: AnalyticsKpiPayload['kpis']
          }>
          setAnalyticsBranches(branchPayload)
        })
        .catch(() => {
          /* ignore transient errors while live */
        })
    }
    refreshBranches()
    const timer = window.setInterval(refreshBranches, 30_000)
    return () => window.clearInterval(timer)
  }, [analyticsLive, canUseAuthenticatedApi, base, authHeaders])

  const downloadBillingDocument = async (
    kind: 'invoice' | 'warranty',
    id: number,
    format: 'html' | 'pdf',
  ) => {
    setBillingErr(null)
    if (!Number.isFinite(id) || id < 1) {
      setBillingErr(`Enter a valid ${kind} id before downloading.`)
      return
    }
    const fmt = billingDocumentFormatSchema.safeParse(format)
    if (!fmt.success) {
      setBillingErr(formatZodError(fmt.error))
      return
    }
    try {
      const path =
        kind === 'invoice'
          ? `billing-warranty/invoices/${id}/document`
          : `billing-warranty/warranty-packs/${id}/document`
      const res = await armsFetch(
        `${base}/api/v1/${path}?${new URLSearchParams({ format: fmt.data })}`,
        { headers: authHeaders },
      )
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const ext = format === 'pdf' ? 'pdf' : 'html'
      a.download = `${kind}-${id}.${ext}`
      a.rel = 'noopener'
      a.click()
      URL.revokeObjectURL(url)
      setBillingMsg(`Downloaded ${kind} ${id} (${format}).`)
    } catch (e) {
      setBillingErr(e instanceof Error ? e.message : 'Download failed')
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

  const loadComplianceAuditEvents = async (opts?: { limit?: number; eventType?: string }) => {
    setComplianceErr(null)
    setComplianceMsg(null)
    const limit = Math.min(Math.max(opts?.limit ?? 50, 1), 200)
    const eventFilter = (opts?.eventType ?? complianceAuditEventType).trim()
    const cp = complianceAuditQuerySchema.safeParse({
      limit,
      eventType: eventFilter || undefined,
    })
    if (!cp.success) {
      setComplianceErr(formatZodError(cp.error))
      return
    }
    try {
      const params = new URLSearchParams({ limit: String(cp.data.limit) })
      const et = cp.data.eventType
      if (et) params.set('eventType', et)
      const res = await armsFetch(`${base}/api/v1/compliance/audit-events?${params}`, {
        headers: authHeaders,
      })
      if (!res.ok) throw new Error(errorMessageFromApiResponseBody(await res.text()))
      setComplianceAudit((await res.json()) as ComplianceAuditEventsPayload)
      setComplianceMsg('Audit events loaded')
    } catch (e) {
      setComplianceErr(e instanceof Error ? e.message : 'Audit query failed')
    }
  }

  return {
    base,
    authHeaders,
    apiHealth,
    roadmap,
    branches,
    hasApiKey: canUseAuthenticatedApi,
    canUseAuthenticatedApi,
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
    profileCustomerId,
    setProfileCustomerId,
    crossBranchProfile,
    serviceHistory,
    historyVehicleId,
    setHistoryVehicleId,
    loadCrossBranchProfile,
    loadCustomerServiceHistory,
    loadVehicleServiceHistory,
    customerDetail,
    loadCustomerDetail,
    selectCustomerFromSearch,
    updateCustomer,
    editVehicleId,
    setEditVehicleId,
    loadVehicleForEdit,
    updateVehicle,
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
    billedLaborHoursForComplete,
    setBilledLaborHoursForComplete,
    jobPartIssueQty,
    setJobPartIssueQty,
    jobCardDetail,
    jobPartIssues,
    jobNoteText,
    setJobNoteText,
    dashboard,
    workshopDirectory,
    workshopLive,
    setWorkshopLive,
    workshopUpdatedAt,
    workshopBranchId,
    setWorkshopBranchId,
    workshopSampleLimit,
    setWorkshopSampleLimit,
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
    inventoryLive,
    setInventoryLive,
    sourceBranchId,
    setSourceBranchId,
    destinationBranchId,
    setDestinationBranchId,
    transferQty,
    setTransferQty,
    transferId,
    setTransferId,
    transferNotes,
    setTransferNotes,
    transfers,
    billingInvoiceId,
    setBillingInvoiceId,
    billingWarrantyPackId,
    setBillingWarrantyPackId,
    billingMsg,
    billingErr,
    invoiceDetail,
    warrantyClaimId,
    setWarrantyClaimId,
    warrantyClaimStatus,
    warrantyClaimRejectionReason,
    setWarrantyClaimRejectionReason,
    analytics,
    analyticsBranches,
    analyticsMsg,
    analyticsErr,
    analyticsFrom,
    setAnalyticsFrom,
    analyticsTo,
    setAnalyticsTo,
    analyticsBranchFilter,
    setAnalyticsBranchFilter,
    analyticsLive,
    setAnalyticsLive,
    analyticsUpdatedAt,
    complianceGates,
    compliancePosture,
    complianceAudit,
    complianceMsg,
    complianceErr,
    complianceAuditEventType,
    setComplianceAuditEventType,
    createCustomer,
    createVehicle,
    runSearch,
    downloadBillingDocument,
    createJobCard,
    assignJobCard,
    startJobCard,
    moveJobCardToQcPending,
    completeJobCard,
    holdJobCard,
    cancelJobCard,
    loadJobCardDetail,
    loadJobPartIssues,
    addJobCardNote,
    issuePartToJob,
    selectJobCardFromSearch,
    searchJobCards,
    loadWorkshopDashboard,
    loadWorkshopDirectory,
    createPart,
    upsertStock,
    loadInventory,
    sendLowStockDigestEmail,
    createTransfer,
    transitionTransfer,
    createInvoiceFromJob,
    generateWarrantyFromInvoice,
    loadBillingFromJob,
    loadInvoiceDetail,
    approveInvoice,
    voidInvoice,
    createWarrantyClaim,
    transitionWarrantyClaim,
    loadAnalytics,
    downloadAnalyticsKpiCsv,
    downloadAnalyticsInvoiceRegisterCsv,
    downloadAnalyticsRevenueSummaryCsv,
    loadComplianceEvidence,
    loadComplianceAuditEvents,
  }
}

export type ArmsAppViewModel = ReturnType<typeof useArmsAppState>

const ArmsAppContext = createContext<ArmsAppViewModel | null>(null)

export function ArmsAppProvider({ children }: { children: ReactNode }) {
  const value = useArmsAppState()
  return createElement(ArmsAppContext.Provider, { value }, children)
}

export function useArmsApp(): ArmsAppViewModel {
  const ctx = useContext(ArmsAppContext)
  if (!ctx) {
    throw new Error('useArmsApp must be used within ArmsAppProvider')
  }
  return ctx
}
