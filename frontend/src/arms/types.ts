export type ApiHealth = {
  status: string
  service: string
  database?: string
  error?: string
}

export type ModuleStatus = {
  module: string
  sprintWindow: string
  status: 'planned' | 'in_progress' | 'baseline_ready'
  notes: string
}

export type Branch = { id: number; code: string; name: string }

export type CustomerRow = {
  id: number
  fullName: string
  phone: string
  branch?: Branch
}

/** Full customer from `GET /customers/:id` (includes nested vehicles). */
export type CustomerDetailRow = CustomerRow & {
  email?: string | null
  vehicles?: Array<{
    id: number
    registrationPlate: string
    make: string
    model: string
    year?: number | null
    branch?: Branch
  }>
}

export type JobCardRow = {
  id: number
  cardNumber: string
  status: string
  technicianId?: string | null
  bayNumber?: string | null
  notes?: string | null
}

export type WorkshopDashboard = {
  branchId: number | null
  meta?: {
    jobSampleLimit: number
    jobRowsLoaded: number
    activeQueueDisplayCap: number
  }
  totals?: {
    allCards: number
    activeCards: number
    completedCards: number
  }
  statusCounts: Record<string, number>
  activeQueue: Array<{
    id: number
    cardNumber: string | null
    status: string
    priority?: string
    branchCode?: string
    customerName?: string
    vehiclePlate?: string
    technicianId?: string | null
    bayNumber?: string | null
    ageMinutes: number
  }>
  bayUtilization?: {
    capacity: number
    baysInUse: number
    percent: number
    perBay: Array<{ bay: string; load: number }>
  }
  technicianWorkload?: Array<{ technicianId: string; activeCards: number }>
}

export type JobPartIssueRow = {
  id: number
  jobCardId: number
  partId: number
  quantity: string
  issuedBy: string
  issuedAt?: string
  part?: { id: number; partNumber: string; name: string }
}

export type InvoiceDetailRow = {
  id: number
  invoiceNumber: string
  status: string
  subtotal: string
  taxAmount: string
  total: string
  lineItems?: Array<{
    lineType: string
    description: string
    quantity: string
    unitPrice: string
    lineTotal: string
  }>
}

export type WorkshopDirectoryPayload = {
  branchId: number | null
  technicianIdsRecent: string[]
  bayOptions: Array<{ label: string; value: string }>
  bayCapacity: number
}

export type CrossBranchProfile = {
  customer: CustomerRow & { email?: string | null }
  vehicles: Array<{
    id: number
    registrationPlate: string
    make: string
    model: string
    branch?: Branch
  }>
  registeredBranches: Branch[]
}

export type ServiceHistoryTimelineEntry = {
  kind: 'job_card'
  occurredAt: string
  jobCard: {
    id: number
    cardNumber: string | null
    status: string
    branchCode: string
    vehiclePlate: string
    complaint: string
  }
  statusEvents: Array<{
    at: string
    fromStatus: string
    toStatus: string
    comment: string | null
  }>
  invoice:
    | { id: number; invoiceNumber: string; total: string }
    | { restricted: true }
    | null
  warranty:
    | { id: number; packageReference: string }
    | { restricted: true }
    | null
}

export type ServiceHistoryResponse = {
  scope: 'customer' | 'vehicle'
  customerId: number
  vehicleId: number | null
  /** null = timeline lists jobs from all branches (touchpoint RBAC; see API docs). */
  jobBranchFilterApplied: number | null
  timeline: ServiceHistoryTimelineEntry[]
}

export type PartRow = {
  id: number
  partNumber: string
  name: string
}

export type StockRow = {
  id: number
  branchId: number
  quantityOnHand: number
  reorderLevel: number
  part: { id: number; partNumber: string; name: string }
}

export type LowStockAlert = {
  stockId: number
  branchId: number
  branchCode: string
  partId: number
  partNumber: string
  partName: string
  quantityOnHand: number
  reorderLevel: number
}

export type TransferRow = {
  id: number
  status: string
  quantity: number
  part?: { partNumber: string; name?: string }
  sourceBranch?: { code: string }
  destinationBranch?: { code: string }
}

export type ComplianceGateRow = {
  id: string
  name: string
  status: string
}

export type ComplianceGatesPayload = {
  gates: ComplianceGateRow[]
  guideReference?: string
}

export type CompliancePosturePayload = {
  api?: { globalPrefix?: string; uriVersioning?: string }
  authentication?: { model?: string }
}

export type ComplianceAuditEventRow = {
  id: number
  eventType: string
  actorRole: string
  actorId: string
  resource: string
  details: string
  createdAt: string
}

export type ComplianceAuditEventsPayload = {
  generatedAt: string
  count: number
  events: ComplianceAuditEventRow[]
}

export type AnalyticsKpiPayload = {
  branchId: number | null
  kpis: {
    meanRepairCycleTimeMinutes: number
    bayUtilizationPercentage: number
    partsStockOutIncidenceRate: number
    partsBilledJobCoveragePercent: number
    partsQuantityIssuedToJobsInSample: number
    warrantyClaimRejectionRate: number
    invoiceTurnaroundTimeMinutes: number
    fleetBillingConsolidationCycleTimeMinutes: number
    userAdoptionByRole: Record<string, number>
  }
  metricDefinitions?: Record<string, string>
  query?: {
    from: string | null
    to: string | null
    limit: number
    offset: number
    jobsConsidered: number
  }
  snapshot: {
    completedJobs: number
    activeJobs: number
    lowStockItems: number
    invoicesIssued: number
    warrantyPacksGenerated: number
  }
}
