export type ApiHealth = { status: string; service: string }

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

export type JobCardRow = {
  id: number
  cardNumber: string
  status: string
  technicianId?: string | null
  bayNumber?: string | null
}

export type WorkshopDashboard = {
  statusCounts: Record<string, number>
  activeQueue: Array<{ id: number; cardNumber: string; status: string; ageMinutes: number }>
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
  part?: { partNumber: string }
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

export type AnalyticsKpiPayload = {
  branchId: number | null
  kpis: {
    meanRepairCycleTimeMinutes: number
    bayUtilizationPercentage: number
    partsStockOutIncidenceRate: number
    warrantyClaimRejectionRate: number
    invoiceTurnaroundTimeMinutes: number
    fleetBillingConsolidationCycleTimeMinutes: number
    userAdoptionByRole: Record<string, number>
  }
  snapshot: {
    completedJobs: number
    activeJobs: number
    lowStockItems: number
    invoicesIssued: number
    warrantyPacksGenerated: number
  }
}
