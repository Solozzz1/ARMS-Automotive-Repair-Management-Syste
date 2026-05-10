# Chapter 4 — Diagram reference (manual drawing guide)

Use this file as a **template** when reproducing diagrams in Word, Visio, draw.io, or on paper. Each block is **Mermaid** source: paste it into [Mermaid Live Editor](https://mermaid.live) to preview, export **SVG/PNG**, or install a Mermaid preview extension in VS Code.

**Conventions for your manual DFDs (if your lecturer requires textbook symbols):**

- **External entity:** square/rectangle, name at centre  
- **Process:** rounded rectangle or circle with numeric label (e.g. `1.0`)  
- **Data store:** open rectangle (two parallel vertical lines) labelled `D1`, `D2`, …  
- **Data flow:** named arrow between symbols  

The diagrams below use Mermaid’s closest equivalents; relabel arrows when you copy to match your module’s notation.

---

## Figure 4.1 — Context diagram (Level 0 DFD) — proposed ARMS

Central process **0** = entire system; arrows show **main data flows** (add/remove labels to match your Chapter 4 text).

```mermaid
flowchart TB
  subgraph entities["External entities"]
    E1[Customer / Fleet]
    E2[Service Advisor]
    E3[Service Manager]
    E4[Technician]
    E5[Parts Department]
    E6[Executive Management]
    E7[Supplier]
    E8[Manufacturer warranty system]
  end

  ARMS(["0 — ARMS\n(Automotive Repair\nManagement System)"])

  E1 <-->|Customer & vehicle details; updates; invoices; history| ARMS
  E2 <-->|Registration; job cards; lookups| ARMS
  E3 <-->|Assignments; workshop status; reports| ARMS
  E4 <-->|Job updates; parts requests| ARMS
  E5 <-->|Stock; transfers; POs; receipts| ARMS
  E6 <-->|Dashboards; KPIs; exports| ARMS
  E7 <-->|Purchase orders; delivery info| ARMS
  E8 <-->|Claim submissions; status| ARMS
```

---

## Figure 4.2 — Level 1 DFD (major processes and data stores)

**Processes:** 1.0–6.0 as in `chapter 4.md`. **Stores:** D1–D8.  
*Note:* In a hand-drawn Level 1 DFD you would draw **each external entity** again at the edges and connect only the flows that apply; this diagram emphasises **process ↔ store** structure for clarity.

```mermaid
flowchart TB
  subgraph processes["Processes"]
    P1["1.0 Customer &\nVehicle Mgmt"]
    P2["2.0 Job card\nprocessing"]
    P3["3.0 Workshop\nmanagement"]
    P4["4.0 Inventory\nmanagement"]
    P5["5.0 Billing &\nwarranty"]
    P6["6.0 Reporting &\nanalytics"]
  end

  D1[("D1 Customer\nRecords")]
  D2[("D2 Vehicle\nRecords")]
  D3[("D3 Job card\nRecords")]
  D4[("D4 Technician\nRecords")]
  D5[("D5 Inventory\nRecords")]
  D6[("D6 Supplier\nRecords")]
  D7[("D7 Invoice\nRecords")]
  D8[("D8 Warranty\nclaim Records")]

  P1 <--> D1
  P1 <--> D2
  P2 <--> D2
  P2 <--> D3
  P3 <--> D3
  P3 <--> D4
  P4 <--> D5
  P4 <--> D6
  P4 <--> D3
  P5 <--> D3
  P5 <--> D7
  P5 <--> D8
  P5 <--> D2
  P6 <--> D1
  P6 <--> D2
  P6 <--> D3
  P6 <--> D4
  P6 <--> D5
  P6 <--> D7
  P6 <--> D8

  P2 <--> P3
  P3 <--> P4
  P2 <--> P4
  P3 <--> P5
  P2 <--> P5
```

**Manual drawing tip:** Add **external entities** (Advisor, Manager, Technician, etc.) outside this cluster and draw flows such as *Advisor → 1.0* (customer data), *Technician → 4.0* (parts request), *5.0 → Customer* (invoice).

---

## Figure 4.3 — Level 2 DFD — Process 2.0 (job card processing)

Sub-processes **2.1–2.5** with **D2, D3** and manager/technician flows (simplified).

```mermaid
flowchart LR
  ADV[Service Advisor]
  MGR[Service Manager]
  TECH[Technician]

  P21["2.1 Validate\njob request"]
  P22["2.2 Create job\ncard record"]
  P23["2.3 Route to\nservice manager"]
  P24["2.4 Update\njob status"]
  P25["2.5 Validate\ncompletion"]

  D2[("D2 Vehicle")]
  D3[("D3 Job card")]

  ADV -->|concern, service type| P21
  P21 --> P22
  P22 --> D3
  P22 --> P23
  MGR -->|assignment| P23
  P23 --> D3
  TECH -->|status updates| P24
  P24 --> D3
  P24 --> P25
  P25 --> D3
  P21 -.->|lookup| D2
```

---

## Figure 4.4 — Three-tier logical architecture (software components)

```mermaid
flowchart TB
  subgraph tier1["Presentation tier"]
    UI["React + TypeScript SPA\n(Vite build)"]
    UI -->|HTTPS JSON/REST| API
  end

  subgraph tier2["Application tier"]
    API["NestJS API\n(modules, controllers, services)"]
    MOD1["auth-access"]
    MOD2["customer-vehicle"]
    MOD3["job-cards"]
    MOD4["workshop-ops"]
    MOD5["inventory-parts"]
    MOD6["billing-warranty"]
    MOD7["analytics-reporting"]
    MOD8["audit / compliance"]
    API --- MOD1
    API --- MOD2
    API --- MOD3
    API --- MOD4
    API --- MOD5
    API --- MOD6
    API --- MOD7
    API --- MOD8
  end

  subgraph tier3["Data tier"]
    ORM["TypeORM +\nmigrations"]
    DB[("PostgreSQL\n(primary OLTP)")]
    ORM <--> DB
  end

  API --> ORM
```

---

## Figure 4.5 — Physical / deployment view (cloud + branch)

```mermaid
flowchart TB
  subgraph cloud["Cloud (example: African region)"]
    CDN[CDN — static assets]
    LB[Load balancer]
    APP1[App server\nNestJS + Nginx]
    APP2[App server\nNestJS + Nginx]
    DBP[("PostgreSQL\nprimary")]
    DBR[("PostgreSQL\nreplica")]
    OBJ[(Object storage\nattachments)]
    BAK[(Backups)]
    LB --> APP1
    LB --> APP2
    APP1 --> DBP
    APP2 --> DBP
    DBP --> DBR
    APP1 --> OBJ
    APP2 --> OBJ
    DBP --> BAK
  end

  subgraph branch["CROCO branch site"]
    WS[Workstations]
    TAB[Technician tablets]
    RT[Router / firewall]
    VPN[Site-to-site VPN\nor TLS to cloud]
    WS --> RT
    TAB --> RT
    RT --> VPN
  end

  CDN -.->|React bundle| RT
  VPN --> LB
```

---

## Figure 4.6 — Entity–relationship diagram (core ARMS schema)

*Add **Branch** as an entity if every table with `BranchID` is shown in your full schema.*

```mermaid
erDiagram
  CUSTOMER ||--o{ VEHICLE : owns
  VEHICLE ||--o{ JOB_CARD : "service history"
  JOB_CARD ||--o{ ASSIGNMENT : allocated_as
  TECHNICIAN ||--o{ ASSIGNMENT : performs
  JOB_CARD ||--o{ INVOICE : bills
  JOB_CARD ||--o{ WARRANTY_CLAIM : "may generate"
  PART }o--|| SUPPLIER : supplied_by
  PART ||--o{ INVENTORY : stocked_as
  JOB_CARD }o..o{ INVENTORY : "consumes via requests"
  USER ||--o{ AUDIT_LOG : generates

  CUSTOMER {
    int CustomerID PK
    string CustomerType
    string Email
  }

  VEHICLE {
    int VehicleID PK
    string RegistrationNumber
    string VIN
    int CustomerID FK
  }

  JOB_CARD {
    int JobCardID PK
    string JobCardNumber
    string Status
    int VehicleID FK
  }

  TECHNICIAN {
    int TechnicianID PK
    int BranchID FK
  }

  ASSIGNMENT {
    int AssignmentID PK
    int JobCardID FK
    int TechnicianID FK
  }

  PART {
    int PartID PK
    int SupplierID FK
  }

  INVENTORY {
    int InventoryID PK
    int PartID FK
    int BranchID FK
  }

  INVOICE {
    int InvoiceID PK
    int JobCardID FK
  }

  WARRANTY_CLAIM {
    int ClaimID PK
    int JobCardID FK
  }

  SUPPLIER {
    int SupplierID PK
  }

  USER {
    int UserID PK
    string Role
  }

  AUDIT_LOG {
    int LogID PK
    int UserID FK
  }
```

---

## Figure 4.7 — EER: Customer specialisation (disjoint, total)

Use **Crow’s foot** or **UML generalisation** on paper: one superclass **Customer**, three subclasses.

```mermaid
flowchart TB
  C[Customer\n(supertype)\ncommon: ID, contacts, address]

  C --> P[PrivateCustomer\n+ first/last name]
  C --> Co[CorporateCustomer\n+ business name, tax ID]
  C --> F[FleetCustomer\n+ fleet ref, billing rules]

  C -.->|d| P
  C -.->|d| Co
  C -.->|d| F
```

*Annotation for your drawing:* label **{d,t}** = disjoint and total (exactly one subtype).

---

## Figure 4.8 — Job card status (state machine)

```mermaid
stateDiagram-v2
  [*] --> Pending
  Pending --> Assigned : manager assigns
  Assigned --> InProgress : tech starts
  InProgress --> AwaitingParts : parts delay
  AwaitingParts --> InProgress : parts available
  InProgress --> Complete : work done
  Complete --> Invoiced : billing
  Invoiced --> Closed : payment / closure
  Pending --> Cancelled : cancel
  Assigned --> Cancelled : cancel
```

---

##  

```mermaid
sequenceDiagram
  participant SA as Service Advisor
  participant ARMS as ARMS API
  participant SM as Service Manager
  participant T as Technician

  SA->>ARMS: Submit customer, vehicle, concern
  ARMS->>ARMS: Validate
  ARMS->>ARMS: Create job card (pending)
  ARMS-->>SA: Job card number
  ARMS-->>SM: Notify new job
  SM->>ARMS: Open pending jobs
  SM->>ARMS: Assign technician
  ARMS->>ARMS: Check availability
  ARMS-->>SM: Assignment confirmed
  ARMS-->>T: Push assignment to device
  T->>ARMS: Accept / open job
```

---

## Figure 4.10 — Sequence: parts request and inter-branch transfer

```mermaid
sequenceDiagram
  participant T as Technician
  participant ARMS as ARMS API
  participant PA as Parts staff (requesting branch)
  participant PB as Parts staff (sourcing branch)

  T->>ARMS: Request part for job
  ARMS->>ARMS: Check local stock
  ARMS-->>T: Insufficient locally
  ARMS->>ARMS: Find stock at other branch
  ARMS-->>T: Offer transfer from Branch B
  T->>ARMS: Confirm transfer request
  ARMS-->>PA: Approval task
  PA->>ARMS: Approve transfer
  ARMS-->>PB: Pick & ship
  PB->>ARMS: Confirm shipment / adjust stock
  ARMS-->>T: Status updated
```

---

## Figure 4.11 — Role-based main menu (overview)

Use for **navigation wireframes**; detail sub-menus in a second figure or appendix.

```mermaid
mindmap
  root((ARMS menus))
    Service Advisor
      Dashboard
      Customers
      Vehicles
      Job Cards
      Appointments
      Invoicing
      Reports
    Service Manager
      Dashboard
      Workshop
      Job Cards
      Customers
      Technicians
      Inventory
      Reporting
    Technician
      My Jobs
      Parts
      Progress
      Complete
    Parts Staff
      Stock
      Requests
      Transfers
      POs
    Executive
      KPIs
      Branches
      Financial
      Warranty compliance
```

---

## Figure 4.12 — Role-based sub-menu map (navigation depth)

Complements Figure 4.11 by showing second-level and action screens referenced in Section 4.7.1.2.

```mermaid
flowchart LR
  M1["Advisor: Job Cards"] --> M11["Create Job Card"]
  M1 --> M12["Track Status"]
  M1 --> M13["Approvals / Estimates"]
  M1 --> M14["Close-Out Checklist"]

  M2["Manager: Workshop Management"] --> M21["Bay View"]
  M2 --> M22["Live Queue"]
  M2 --> M23["Technician Assignment"]
  M2 --> M24["Shift Handover Notes"]

  M3["Parts: Inventory"] --> M31["Branch Stock"]
  M3 --> M32["Reservations"]
  M3 --> M33["Transfer Requests"]
  M3 --> M34["Reorder Suggestions"]
  M3 --> M35["Goods Receiving"]

  M4["Executive: Reporting"] --> M41["Operations Summary"]
  M4 --> M42["Technician Productivity"]
  M4 --> M43["CSAT"]
  M4 --> M44["Warranty Approval Rates"]
  M4 --> M45["Parts Turnover"]

  M5["Administrator"] --> M51["User Create / Disable"]
  M5 --> M52["Password Reset Workflow"]
  M5 --> M53["Branch Scope"]
  M5 --> M54["Role Matrix"]
  M5 --> M55["Audit Filters"]
```

---

## Figure 4.13 — Input design flow (validation and save)

Represents the common input pipeline for customer, vehicle, job card, sign-in, parts, transfer, PO, warranty, and user-admin forms in Section 4.7.2.

```mermaid
flowchart TB
  U[User opens form] --> F[Populate defaults and lookups]
  F --> E[User enters values]
  E --> V1[Client-side validation\nrequired, type, format]
  V1 -->|invalid| FE[Inline field errors + guidance]
  FE --> E
  V1 -->|valid| V2[Server-side validation\nscope, uniqueness, business rules]
  V2 -->|invalid| AE[API error response + audit note if privileged action]
  AE --> E
  V2 -->|valid| TX[Persist in transaction]
  TX --> AUD[Write audit event where applicable]
  AUD --> OK[Success toast + updated list/detail view]
```

---

## Figure 4.14 — Output design map (documents and dashboards)

Maps output artefacts in Section 4.7.3 to destination channels.

```mermaid
flowchart LR
  ARMS[ARMS services + reporting]

  ARMS --> O1[Job Card output]
  ARMS --> O2[Customer invoice]
  ARMS --> O3[Inventory report]
  ARMS --> O4[Management dashboard]
  ARMS --> O5[Warranty documentation pack]
  ARMS --> O6[Inter-branch transfer docket]
  ARMS --> O7[Purchase order output]
  ARMS --> O8[Cross-branch service history]
  ARMS --> O9[Fleet period statement]
  ARMS --> O10[Scheduled operational reports]

  O1 --> C1[Technician tablet / print]
  O2 --> C2[Counter print / email / portal]
  O3 --> C3[Branch ops + executive review]
  O4 --> C4[Executive and manager UI]
  O5 --> C5[Manufacturer portal / audit]
  O6 --> C6[Shipping + receiving sign-off]
  O7 --> C7[Supplier communication]
  O8 --> C8[Advisor diagnostic lookup]
  O9 --> C9[Corporate billing contact]
  O10 --> C10[CSV/PDF distribution list]
```

---

## Figure 4.15 — Algorithm flowchart: Technician assignment optimisation

Visual companion for Algorithm 1 in Section 4.8.

```mermaid
flowchart TB
  S([Start]) --> I[Input job card, priority, required skills]
  I --> C[Collect active available technicians with required skills]
  C --> Q{Any candidates?}
  Q -->|No| N[Return failure / queue escalation]
  N --> E([End])
  Q -->|Yes| P{Priority level}
  P -->|Emergency| R1[Pick minimum workload]
  P -->|High| R2[Prefer Master skill,\nthen minimum workload]
  P -->|Normal/Low| R3[Pick minimum workload]
  R1 --> A[Create assignment]
  R2 --> A
  R3 --> A
  A --> U[Update job status = Assigned]
  U --> T[Notify technician]
  T --> M[Notify service manager]
  M --> Y[Return success]
  Y --> E
```

---

## Figure 4.16 — Algorithm flowchart: Inventory reorder recommendation

Visual companion for Algorithm 2 in Section 4.8.

```mermaid
flowchart TB
  S([Start]) --> I[Input branch + review window]
  I --> L[Load parts with on-hand,\nreserved, on-order, reorder level]
  L --> X{For each part}
  X --> AV[Compute available = on-hand - reserved]
  AV --> D[Estimate days of supply from consumption trend]
  D --> Z{available <= reorder level\nOR days of supply below threshold?}
  Z -->|No| K[No action]
  Z -->|Yes| Q[Recommend reorder quantity\n(target coverage - available - on-order)]
  Q --> P[Attach preferred supplier + lead time]
  P --> O[Add to reorder suggestion list]
  K --> X
  O --> X
  X -->|done| R[Publish reorder suggestions]
  R --> E([End])
```

---

## Figure 4.17 — Security layers (operational summary)

Maps to Section **4.9** (physical / network / operational).

```mermaid
flowchart TB
  subgraph phys["4.9.1 Physical"]
    DC[Cloud DC controls]
    BR[Branch: locked comms room,\ncharging stations, shredding]
  end

  subgraph net["4.9.2 Network"]
    TLS[TLS 1.3]
    VPN[VPN site-to-site]
    WAF[WAF / rate limits]
    SEG[Segmentation: DB private subnet]
  end

  subgraph ops["4.9.3 Operational"]
    RBAC[RBAC + MFA privileged]
    AUD[Audit logging]
    BK[Backups & DR tests]
    IR[Incident response]
  end

  phys --> net
  net --> ops
```

---

## Quick checklist vs `chapter 4.md`

| Section | Diagram(s) in this file |
|--------|-------------------------|
| 4.2.1 Context + DFD | Fig 4.1, 4.2, 4.3 |
| 4.3 Architecture | Fig 4.4 |
| 4.4 Physical | Fig 4.5 |
| 4.5 ER / EER | Fig 4.6, 4.7, 4.8 |
| 4.6 Program / sequence | Fig 4.9, 4.10 |
| 4.7 Interface (menu/input/output) | Fig 4.11, 4.12, 4.13, 4.14 |
| 4.8 Pseudo code | Fig 4.15, 4.16 |
| 4.9 Security | Fig 4.17 |

When submitting your thesis/report, **insert exported figures** next to the matching sections in Chapter 4 and update captions (**Figure 4.x**) to match your institution’s numbering rules.
