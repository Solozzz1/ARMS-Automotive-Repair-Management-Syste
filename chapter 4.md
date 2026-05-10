CHAPTER 4: DESIGN PHASE

**Document formatting (submission).** Typeset this chapter in **Times New Roman**, **12 pt** (or the size required by your faculty), with **1.5 line spacing** for all body paragraphs. In Microsoft Word: set the document’s default font to Times New Roman 12 pt; open **Paragraph** settings and set **Line spacing** to **1.5 lines**; for a clean layout, set **Before/After** paragraph spacing to **0 pt** unless your template specifies otherwise. Apply the same font to **tables**; keep **figure and table captions** in Times New Roman unless your guide demands otherwise. **Headings** may remain Times New Roman (bold, appropriate sizes) for consistency.

**Page budget note.** With Times New Roman 12 pt, 1.5 spacing, and typical A4 margins, body text often fits roughly **400–450 words per page** (figures and tables add pages separately). After inserting diagrams from `chapter-4-diagrams.md`, use Word’s print layout to confirm the chapter stays within your **25-page** limit and adjust figure sizes if needed.

---

4.1 Introduction

This chapter presents the **design phase** of the **Automotive Repair Management System (ARMS)** proposed for **CROCO Motors**, Zimbabwe. It translates the **evidence-based requirements** in Chapter 3 (especially Section 3.8) and the **feasibility commitments** in Chapter 2 into an implementable blueprint: how the system will work at process and data level (Section 4.2), how **software** and **hardware** elements interact (Sections 4.3–4.4), how persistent data are structured (Section 4.5), how program components collaborate (Section 4.6), how staff will navigate inputs and outputs (Section 4.7), how critical logic is specified before coding (Section 4.8), and how **physical, network, and operational** security align with quality attributes already stated for the successor system (Section 4.9).

The design is intentionally **traceable** to Chapter 1 objectives: unified customer/vehicle records and cross-branch history (Obj. 1); digital job cards and workshop visibility (Obj. 2); inventory truth and transfers (Obj. 3); invoicing and warranty documentation (Obj. 4); and analytics dashboards (Obj. 5). It also responds directly to the **manual-system weaknesses** catalogued in Chapter 3 (fragmentation, poor visibility, inventory blindness, warranty pack risk, delayed reporting, informal coordination).

**Figure placement:** Exported diagrams for this chapter should follow the same practice as Chapters 1–3 (insert figures in the word processor). Mermaid sources and export guidance are maintained in `chapter-4-diagrams.md` (Figures 4.1–4.17) for context diagram, Level 1/2 DFD, architecture, deployment, ER/EER, sequences, menus, and security layers.

**Design method.** The chapter follows established systems analysis guidance: move from **requirements baseline** to **architecturally significant decisions**, then to **data and interface contracts** that developers can implement and testers can verify (Satzinger, Jackson and Burd, 2016; Sommerville, 2016). Where Chapter 3 stayed deliberately on the **as-is manual system**, Chapter 4 is the **to-be specification**—still grounded in organisational field evidence, but now expressed in **models** (process, data, deployment) that reduce ambiguity before construction.

**Traceability (Chapter 3 Section 3.8 to design artefacts).** Table 4.0 links representative **functional requirements** to the sections where they are instantiated. This preserves research rigour (requirements are not “lost” in narrative) and supports test planning in Chapter 5.

Table 4.0: Requirements-to-design traceability (illustrative)

| Chapter 3 requirement theme | Primary design response (this chapter) |
|------------------------------|----------------------------------------|
| Centralised customer/vehicle; cross-branch history | Section 4.2 processes 1.0, 6.0; Section 4.5 Customer/Vehicle; Section 4.8 Algorithm 4 (retrieval logic) |
| Digital job card; live workshop visibility | Section 4.2 processes 2.0–3.0; Section 4.5 JobCard/Assignment; Section 4.6 sequences; Section 4.7 outputs O1/O4 |
| Enterprise inventory; transfers | Section 4.2 process 4.0; Section 4.5 Inventory/Transfer; Section 4.8 Algorithm 2 |
| Invoicing; structured warranty packs | Section 4.2 process 5.0; Section 4.5 Invoice/WarrantyClaim; Section 4.7 outputs O2/O5; Section 4.8 Algorithm 3 |
| RBAC; audit; operational security | Section 4.5 User/AuditLog; Section 4.9; Section 4.7 form F16 |
| Performance, availability, degraded connectivity | Sections 4.3–4.4 scaling patterns; Section 4.2 narrative on queued client updates |

---

4.2 System Design (How will the system work?)

ARMS is a **web-based, centralised** service platform. Authorised staff at any branch authenticate to a single logical system; **customer, vehicle, job, inventory, billing, and warranty** artefacts share one **transactional core** (PostgreSQL), accessed only through authenticated application services. This directly addresses the **paper-and-telephone integration** described in Chapter 3: instead of branch-local files and ad hoc calls, workflows move through **defined states**, **timestamps**, and **role-based visibility** (Laudon and Laudon, 2021; Satzinger, Jackson and Burd, 2016).

**End-to-end workflow (proposed).** On arrival, a **service advisor** registers or retrieves **customer** and **vehicle** master data; the system returns **cross-branch service history** by registration or VIN. The advisor opens a **digital job card** (concern, service type, priority, odometer, notes). The **service manager** sees new work on a **branch dashboard**, assigns **technician(s)** and **bay** context where used, and monitors queue risk. The **technician** consumes the job on a **tablet-oriented** UI, updates **status** as work progresses, and raises **parts demand** digitally. **Parts staff** see **enterprise stock** (on hand, reserved, on order), approve **inter-branch transfers**, and record **receipts** and **purchase orders**. On **completion**, billing artefacts and **structured warranty evidence** are composed from the same transactional record, reducing retrospective folder assembly. **Executives** consume **KPIs** and exports without manual consolidation—closing the reporting gap identified in Chapter 3.

The proposed environment still respects **field realities** noted in Chapter 3 (variable connectivity): the client may **queue non-conflicting updates** where policy allows, synchronising when the session stabilises, so digitisation does not assume uninterrupted fibre at every bay.

4.2.1 Context Diagram and DFD of the Proposed System

**Context diagram (Level 0).** The system boundary is **ARMS**. External entities exchange data with the boundary process **0** (whole system). Typical entities align with Chapter 3 actors: **Customer / Fleet**, **Service Advisor**, **Service Manager**, **Technician**, **Parts Department**, **Executive Management**, **Supplier**, and (where integrated) **Manufacturer warranty channel**. Principal flows include: registration and job intake; assignments and status; stock checks, transfers, and purchase orders; invoices and history; claims and statuses; dashboards and exports. **Figure 4.1** (`chapter-4-diagrams.md`) provides a labelled template for the student’s final drawing.

**Level 1 DFD.** ARMS decomposes into six major processes consistent with the module boundaries later in Section 4.6:

| Process | Purpose | Primary stores |
|--------|---------|----------------|
| **1.0** Customer & vehicle management | Master data, duplicates control, cross-branch reads | D1 Customers, D2 Vehicles |
| **2.0** Job card processing | Create, route, transition states, completion validation | D3 Job cards, D2 Vehicles |
| **3.0** Workshop management | Assignments, bays/queues, workload signals | D3, D4 Technicians |
| **4.0** Inventory management | Stock, reservations, transfers, supplier orders | D5 Inventory, D6 Suppliers, D3 |
| **5.0** Billing & warranty | Invoices, payments metadata, claim packages | D7 Invoices, D8 Warranty claims, D3 |
| **6.0** Reporting & analytics | KPIs, scheduled extracts | Read-only use of D1–D8 |

**Data stores (summary):** D1 Customer records; D2 Vehicle records; D3 Job card records; D4 Technician records; D5 Inventory records; D6 Supplier records; D7 Invoice records; D8 Warranty claim records.

**Level 2 (illustrative).** **Process 2.0** refines to **2.1** validate request → **2.2** create job record → **2.3** route to manager queue → **2.4** status updates (technician) → **2.5** validate completion. Equivalent refinements can be produced for 4.0 (reservation vs transfer) and 5.0 (invoice vs claim) during build. **Figures 4.2–4.3** in `chapter-4-diagrams.md` mirror this structure for manual reproduction.

---

4.3 Architectural Design

ARMS adopts a **three-tier** logical architecture so presentation, business rules, and persistence can evolve independently while preserving **one logical data model** across branches (Sommerville, 2016; Laudon and Laudon, 2021).

**Presentation tier.** A **React + TypeScript** single-page application (Vite build) implements **role-aware** navigation and field-level permissions. It communicates with the application tier **only** over **HTTPS** via **JSON/REST**, satisfying the interoperability and usability constraints in Chapter 3 (Section 3.8.2).

**Application tier.** A **NestJS (Node.js)** service exposes modular controllers and injectable services: **identity and access**; **customer-vehicle**; **job-cards**; **workshop-ops**; **inventory-parts**; **billing-warranty**; **analytics-reporting**; **audit / compliance**. Cross-cutting concerns—configuration from environment variables, validation, auth guards, auditing—are applied at the API boundary (Satzinger, Jackson and Burd, 2016). Persistence uses **TypeORM** repositories rather than ad hoc SQL in controllers, supporting testability and schema migrations.

**Data tier.** **PostgreSQL** is the authoritative **OLTP** store (Chapter 2 technical feasibility). Read replicas or caching may be added for heavy dashboards; **jobs, movements, and financial postings** remain on the primary. **Figure 4.4** (`chapter-4-diagrams.md`) summarises component interaction.

---

4.4 Physical Design

Physical design shows how **branch hardware** and **cloud infrastructure** jointly deliver availability and performance targets from Chapter 3 (Section 3.8.2).

**Cloud deployment (summary).** Regionally proximate hosting (e.g. African footprint) reduces latency for Zimbabwean branches. **TLS-terminated** ingress (load balancer + reverse proxy) fronts **stateless** API instances; **PostgreSQL** primary with **replica** for reporting; **object storage** for attachments; **automated backups** (daily + retained per policy). **Figure 4.5** in `chapter-4-diagrams.md` depicts deployment.

**Branch hardware (indicative).**

| Branch scale | Workstations | Tablets | Printers | Connectivity (indicative) |
|-------------|--------------|---------|----------|---------------------------|
| Large (e.g. Harare, Bulawayo) | 5–8 | 10–15 | 2–3 | Business fibre 50 Mbps+ |
| Medium (e.g. Mutare, Gweru) | 3–5 | 6–10 | 1–2 | Fibre ~20 Mbps+ or equivalent |
| Small / satellite | 2–3 | 3–5 | 1 | Fibre or LTE with failover |

**Network.** Branch **firewall/router**; **Wi-Fi** for tablets; optional **site-to-site VPN** to cloud depending on provider architecture. **Local caching** may buffer read-heavy artefacts where justified, with **reconciliation** to the centre on reconnect—acknowledging the infrastructural caveats in Chapter 3.

---

4.5 Database Design

The database is **relational**, **normalised** for integrity, with controlled denormalisation only where reporting performance requires it (Elmasri and Navathe, 2016). Design supports **branch scope** (`BranchID` on employment, inventory, and job context), **stateful jobs**, **stock reservations**, and **auditability**.

4.5.1 Entity–Relationship Overview

**Customer** (1) — owns — (N) **Vehicle**; **Vehicle** (1) — service history — (N) **JobCard**. **JobCard** links to **Assignment** (N:M with **Technician** via associative entity). **JobCard** generates **Invoice** and optional **WarrantyClaim**. **Part** is supplied by **Supplier**; **Inventory** holds **Part** quantities **per branch**. **User** accounts link to staff identities; **AuditLog** records sensitive actions. **TransferRequest** (and purchase order tables, not fully expanded here) model inter-branch fulfilment. **Figure 4.6** (`chapter-4-diagrams.md`) shows a core ER sketch for reproduction as a full Crow’s-foot diagram.

4.5.2 Enhanced (EER) Considerations

**Customer specialisation (disjoint, total).** **PrivateCustomer**, **CorporateCustomer**, and **FleetCustomer** subtypes inherit common identifiers and contacts; corporate/fleet carry **billing references** and authorised contacts needed for consolidated fleet statements (Chapter 1). **Figure 4.7** in `chapter-4-diagrams.md` shows the generalisation.

**Job lifecycle.** **JobCard.Status** forms a **state machine** (Pending → Assigned → InProgress ↔ AwaitingParts → Complete → Invoiced → Closed; cancel paths as policy dictates), aligning validation rules in services and UI (**Figure 4.8**).

**Inventory truth.** **Part** master is global; **Inventory** is branch-specific with **reserved** and **on-order** counters, preventing the “telephone stock check” pattern analysed in Chapter 3.

4.5.3 Data Dictionary (Consolidated)

The dictionary below condenses the main tables while preserving **types, keys, and intent**. **Normalisation:** master entities (Customer, Vehicle, Part, Supplier) separate repeating groups; **operational tables** (JobCard, Assignment, Inventory) minimise update anomalies; **line-item tables** (`JobLabourLine`, `JobPartsIssue`, `InvoiceLine`) should be added in implementation for full **third normal form** where repeating line data would otherwise denormalise job headers (Elmasri and Navathe, 2016). **Branch** should appear explicitly as an entity with `BranchID` referenced by jobs, inventory, and user scope. **Indexing strategy (indicative):** unique indexes on `Vehicle(RegistrationNumber)`, `Vehicle(VIN)`, `JobCard(JobCardNumber)`, `Invoice(InvoiceNumber)`; composite indexes on `Inventory(PartID, BranchID)` and `JobCard(BranchID, Status, DateOpened)` to support floor queues and reporting.

**Table: Customer**

| Attribute | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| CustomerID | INT | PK, identity | Surrogate key |
| CustomerType | ENUM | NOT NULL | Private, Corporate, Fleet |
| FirstName, LastName | VARCHAR | Conditional | Private persons |
| BusinessName | VARCHAR | Conditional | Corporate / fleet |
| Email | VARCHAR | UNIQUE, NOT NULL | Primary electronic contact |
| PhoneNumber | VARCHAR | NOT NULL | MSISDN / landline |
| PhysicalAddress | VARCHAR | NOT NULL | Street-level address |
| DateRegistered | DATETIME | Default now | Registration audit |

**Table: Vehicle**

| Attribute | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| VehicleID | INT | PK, identity | Surrogate key |
| CustomerID | INT | FK → Customer | Owner |
| RegistrationNumber | VARCHAR | UNIQUE, NOT NULL | Plate |
| VIN | CHAR(17) | UNIQUE, NOT NULL | Identifier |
| Make, Model | VARCHAR | NOT NULL | Franchise alignment |
| YearOfManufacture | SMALLINT | NOT NULL | Model year |
| EngineNumber, Colour | VARCHAR | NOT NULL | Workshop identity |
| CurrentOdometer | INT | NOT NULL | Latest known mileage |

**Table: JobCard**

| Attribute | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| JobCardID | INT | PK, identity | Surrogate key |
| JobCardNumber | VARCHAR | UNIQUE, NOT NULL | Human-readable ref |
| VehicleID | INT | FK → Vehicle, NOT NULL | Subject vehicle |
| BranchID | INT | FK | Servicing branch |
| CustomerConcern | TEXT | NOT NULL | Intake narrative |
| ServiceType | ENUM | NOT NULL | Routine, Major, Repair, Warranty |
| PriorityLevel | ENUM | NOT NULL | Low…Emergency |
| Status | ENUM | NOT NULL | Workflow state |
| DateOpened, DateAssigned, DateCompleted | DATETIME | Nullable | Lifecycle timestamps |
| OdometerReading | INT | NOT NULL | Check-in mileage |

**Table: Technician**

| Attribute | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| TechnicianID | INT | PK, identity | Surrogate key |
| EmployeeNumber | VARCHAR | UNIQUE, NOT NULL | HR id |
| FirstName, LastName | VARCHAR | NOT NULL | Name |
| BranchID | INT | FK | Home branch |
| SkillLevel | ENUM | NOT NULL | Junior, Senior, Master |
| Specialisation | VARCHAR | NULL | Discipline |

**Table: Assignment** (JobCard ↔ Technician)

| Attribute | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| AssignmentID | INT | PK, identity | Surrogate key |
| JobCardID | INT | FK | Job |
| TechnicianID | INT | FK | Assignee |
| AssignedAt, CompletedAt | DATETIME | | Work interval |
| LabourHours | DECIMAL(6,2) | | Chargeable labour |

**Table: Part**

| Attribute | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| PartID | INT | PK, identity | Surrogate key |
| PartNumber | VARCHAR | UNIQUE, NOT NULL | Manufacturer number |
| PartName, Category | VARCHAR | NOT NULL | Catalogue |
| SupplierID | INT | FK → Supplier | Primary vendor |
| UnitCost, SellingPrice | DECIMAL(12,2) | NOT NULL | Costing |
| ReorderLevel, ReorderQty | INT | NOT NULL | Replenishment |

**Table: Inventory**

| Attribute | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| InventoryID | INT | PK, identity | Surrogate key |
| PartID | INT | FK | Part |
| BranchID | INT | FK | Location |
| QuantityOnHand | INT | NOT NULL | Physical |
| QuantityReserved | INT | NOT NULL | For open jobs |
| QuantityOnOrder | INT | NOT NULL | Pipeline |

**Table: Invoice**

| Attribute | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| InvoiceID | INT | PK, identity | Surrogate key |
| InvoiceNumber | VARCHAR | UNIQUE, NOT NULL | Document ref |
| JobCardID | INT | FK | Source job |
| InvoiceDate | DATETIME | Default now | Issue time |
| Subtotal, TaxAmount, TotalAmount | DECIMAL(14,2) | NOT NULL | Money |
| PaymentStatus | ENUM | NOT NULL | Paid, Unpaid, Partial |

**Table: WarrantyClaim**

| Attribute | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| ClaimID | INT | PK, identity | Surrogate key |
| JobCardID | INT | FK | Evidence source |
| ClaimNumber | VARCHAR | UNIQUE | External/case ref |
| ManufacturerName | VARCHAR | NOT NULL | From vehicle make |
| ClaimStatus | ENUM | NOT NULL | Draft…Paid |
| SubmissionDate, ApprovalDate | DATETIME | Nullable | Workflow |
| TrackingReference | VARCHAR | Nullable | Portal id |

**Table: User**

| Attribute | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| UserID | INT | PK, identity | Surrogate key |
| Username | VARCHAR | UNIQUE, NOT NULL | Login |
| PasswordHash | VARCHAR | NOT NULL | Bcrypt/Argon2 |
| Role | ENUM | NOT NULL | RBAC role |
| BranchID | INT | FK, Nullable | Scope |
| AccountStatus | ENUM | NOT NULL | Active, Suspended |
| LastLogin | DATETIME | Nullable | Security |

**Table: AuditLog**

| Attribute | Type | Constraints | Description |
|-----------|------|-------------|-------------|
| LogID | BIGINT | PK, identity | Event id |
| UserID | INT | FK, Nullable | Actor |
| Action, EntityAffected | VARCHAR | NOT NULL | Semantics |
| RecordID | VARCHAR | Nullable | Target key |
| Timestamp | DATETIME | NOT NULL | UTC |
| IPAddress, UserAgent | VARCHAR | Nullable | Forensics |

---

4.6 Program Design

4.6.1 Packages / Modules (Server)

Server code is organised by **feature modules** (each with controllers, services, entities): **auth-access**; **customer-vehicle**; **job-cards**; **workshop-ops**; **inventory-parts**; **billing-warranty**; **analytics-reporting**; **audit-governance**. Shared bootstrap registers database connectivity, configuration, global filters, and migration runner. The React client mirrors domains with **route groups** and thin API clients.

4.6.2 Key Classes / Services (Logical)

| Component | Responsibility |
|-----------|----------------|
| Controllers | HTTP mapping, DTO validation surface |
| Services | State transitions, pricing/tax, transfer rules, claim assembly |
| Repositories / Entities | Persistence mapping, integrity |
| Guards / Interceptors | JWT, RBAC, branch scope, structured audit |

**Collaboration principle:** orchestration stays in **services**, not triggers—preserving unit tests and clarity (Sommerville, 2016).

4.6.3 Sequence Diagrams (Narrative Summary)

Two high-risk flows are specified graphically in **Figures 4.9–4.10** (`chapter-4-diagrams.md`): (**A**) advisor creates job → manager assigns → technician accepts; (**B**) technician requests part → local shortage → transfer approval → ship/receive → status to floor. These operationalise Chapter 3 requirements on **digital jobs**, **inventory truth**, and **auditable movement**.

---

4.7 Interface Design

Principles follow **ISO/IEC 25010** usability and security themes referenced in Chapter 3: shallow navigation by role, immediate validation, large touch targets for technicians, and **least-privilege** visibility (ISO/IEC, 2011).

4.7.1 Menu Design

4.7.1.1 Main Menu (by role)

| Role | Top-level entries |
|------|-------------------|
| Service Advisor | Dashboard; Customers; Vehicles; Job Cards; Appointments; Invoicing; Reports |
| Service Manager | Dashboard; Workshop; Job Cards; Customers; Technicians; Inventory; Reporting |
| Technician | My Jobs; Parts; Progress; Complete; Schedule; Vehicle History |
| Parts Staff | Stock; Requests; Transfers; Receiving; Purchase Orders; Suppliers |
| Executive / leadership | Group Dashboard; Branch Comparison; KPIs; Financial; Warranty Compliance |
| System Administrator (if deployed) | Users; Roles; Audit; Integrations |

4.7.1.2 Sub-Menus (Representative)

| Main entry | Sub-menus / actions |
|------------|---------------------|
| Advisor → Job Cards | Create; Track; Approvals/Estimates; Close-out |
| Manager → Workshop | Bay view; Live queue; Assignment; Handover notes |
| Parts → Inventory | Branch stock; Reservations; Transfers; Reorder hints; Receiving |
| Executive → Reporting | Operations summary; Productivity; CSAT; Warranty approval rates; Parts turnover |
| Administrator | User create/disable; Password reset; Branch scope; Role matrix; Audit filters |

**Figures 4.11–4.12** in `chapter-4-diagrams.md` provide mind-map style navigation aids.

4.7.2 Input Design (All Forms — Consolidated Specification)

The following table **lists every input form** required for ARMS operation (Chapter 3 Section 3.8.1 coverage), with **purpose**, **critical fields**, and **validation summary**. Detailed field layouts are implemented in the UI component library; all forms pass through **client validation** then **server validation** and **audit** on privileged actions (**Figure 4.13**).

| # | Form / screen | Primary user | Critical inputs | Validation / rules (summary) |
|---|---------------|--------------|-----------------|------------------------------|
| F1 | Customer registration | Advisor | Type, names/business, email, phone, address | Email unique; conditional name/business; ZW phone pattern |
| F2 | Vehicle registration | Advisor | Reg, VIN, make (franchise), model, year, engine, colour, odometer | VIN length/checksum; reg format; make from controlled list |
| F3 | Job card create | Advisor | Customer, vehicle, service type, priority, concern, odometer | Vehicle must belong to customer; concern non-empty |
| F4 | Staff sign-in | All | Username, password, branch context | Lockout policy; MFA step when required |
| F5 | Password / MFA recovery | All | Staff id / email per policy | Rate limited; audit |
| F6 | Technician assignment | Manager | Job, technician(s), bay optional | Availability; skill hints for high priority |
| F7 | Job status update | Technician | Status, time notes | Allowed transitions only |
| F8 | Parts request | Technician/Advisor | Job, part, qty, urgency | Qty > 0; open job scope |
| F9 | Transfer approval | Parts/Manager | Transfer id, decision, reason if reject | Dual-branch integrity |
| F10 | Goods receiving | Parts | PO / ASN, quantities | Post to on-hand / on-order |
| F11 | Purchase order capture | Parts | Supplier, branch, line grid | Supplier active; branch scope |
| F12 | Invoice generate/review | Advisor/Cashier | Job, lines, tax | Job complete gate; totals |
| F13 | Payment capture | Cashier | Amount, method, reference | Reconcile to invoice |
| F14 | Warranty claim initiation | Advisor/Manager | Job, checklist, codes | Warranty service type; completeness |
| F15 | Fleet account maintenance | Advisor/Finance | Fleet id, billing contacts, terms | Unique fleet key; CSV import validated |
| F16 | User administration | Admin | Name, roles, branch scope | Separation of duties |

4.7.3 Output Design (All Outputs / Reports)

| # | Output | Audience | Channel | Content summary |
|---|--------|----------|---------|-----------------|
| O1 | Digital job pack | Technician, floor | Tablet / print | IDs, concern, status, parts/labour lines |
| O2 | Customer invoice | Customer | Print / email | Itemised labour/parts, tax, totals |
| O3 | Inventory position | Parts, manager | Screen / PDF | On hand, reserved, on order, reorder |
| O4 | Management dashboard | Manager, executive | Web | KPIs: queue, turnaround, bays, warranty |
| O5 | Warranty documentation pack | Manufacturer, audit | PDF / bundle | Evidence trail from job |
| O6 | Inter-branch transfer docket | Parts, logistics | Print / digital | Branches, qty, approvals, signatures |
| O7 | Purchase order | Supplier | PDF / EDI-ready | Lines, delivery, terms |
| O8 | Cross-branch service history | Advisor | Screen / PDF | Jobs by vehicle across branches |
| O9 | Fleet period statement | Fleet billing | PDF / CSV | Invoices/credits by period |
| O10 | Scheduled operational reports | Leadership | Email / portal | CSV/PDF extracts |

**Figure 4.14** maps outputs to channels.

---

4.8 Pseudo Code

Pseudo code documents **algorithmic intent** for four critical paths: technician assignment under priority rules; inter-branch fulfilment when local stock is insufficient; warranty package compilation before external submission; and **cross-branch service history** retrieval that operationalises the “single vehicle view” requirement from Chapter 3 (Satzinger, Jackson and Burd, 2016). **Figures 4.15–4.16** provide optional flowchart companions for inventory-style logic; assignment and history paths can be drawn similarly if required by the examiner.

**Algorithm 1 — Technician assignment (priority-aware)**

```
BEGIN AssignTechnician(jobCardId, requiredSkills, priority)
  techs ← ActiveTechniciansWithSkills(requiredSkills)
  techs ← FilterAvailable(techs)
  IF techs is empty THEN
    SetJobStatus(jobCardId, PendingAssignment)
    Notify(ServiceManager, "No eligible technician")
    RETURN Failure
  END IF
  IF priority = Emergency THEN
    chosen ← MinBy(techs, CurrentWorkload)
  ELSE IF priority = High THEN
    chosen ← FirstMasterElseMinWorkload(techs)
  ELSE
    chosen ← MinBy(techs, CurrentWorkload)
  END IF
  CreateAssignment(jobCardId, chosen.id)
  SetJobStatus(jobCardId, Assigned)
  Notify(chosen, "New assignment")
  Notify(ServiceManager, "Assigned")
  RETURN Success
END
```

**Algorithm 2 — Parts fulfilment with inter-branch transfer**

```
BEGIN FulfilPartDemand(partId, branchId, qty, jobCardId)
  available ← OnHand(partId, branchId) - Reserved(partId, branchId)
  IF available ≥ qty THEN
    Reserve(partId, branchId, qty, jobCardId)
    RETURN Success_Local
  END IF
  deficit ← qty - available
  candidates ← OtherBranchesWithStock(partId, exclude=branchId)
  SortBy(candidates, TransferCostOrDistance)
  FOR EACH c IN candidates WHILE deficit > 0
    moveQty ← Min(deficit, AvailableAt(c))
    CreateTransfer(from=c, to=branchId, partId, moveQty, jobCardId)
    deficit ← deficit - moveQty
  END FOR
  Notify(PartsStaff, "Transfers created or partial")
  RETURN Partial_Or_Scheduled
END
```

**Algorithm 3 — Warranty claim compilation**

```
BEGIN CompileWarrantyClaim(jobCardId)
  job ← LoadJob(jobCardId)
  IF job.status ≠ Complete OR job.serviceType ≠ Warranty THEN
    RETURN Error("Invalid state for warranty")
  END IF
  vehicle ← LoadVehicle(job.vehicleId)
  customer ← LoadCustomer(vehicle.customerId)
  pack ← CollectStructuredEvidence(job, vehicle, customer)
  IF NOT IsComplete(pack, franchiseRules(vehicle.make)) THEN
    RETURN Error(ListMissing(pack))
  END IF
  claim ← NewWarrantyClaim(jobCardId, vehicle.make)
  claim.documentation ← pack
  claim.status ← Submitted
  Persist(claim)
  SendToManufacturerChannel(claim) // or queue for batch integration
  RETURN Success(claim.reference)
END
```

**Algorithm 4 — Cross-branch service history retrieval**

```
BEGIN ServiceHistoryLookup(registration OR vin)
  IF registration provided THEN vehicle ← FindVehicleByReg(registration)
  ELSE vehicle ← FindVehicleByVIN(vin)
  END IF
  IF vehicle is NULL THEN RETURN NotFound END IF
  customer ← LoadCustomer(vehicle.customerId)
  jobs ← ListJobsForVehicleOrdered(vehicle.id, DESC DateOpened)
  history ← EmptyList
  FOR EACH j IN jobs
    lines ← { jobNo: j.number, type: j.serviceType, opened: j.opened,
              completed: j.completed, branch: j.branchId,
              invoiceTotal: InvoiceTotalIfAny(j.id),
              parts: SummarisePartsIssued(j.id),
              technicians: NamesFromAssignments(j.id) }
    Append(history, lines)
  END FOR
  RETURN { vehicle, customer, history }
END
```

---

4.9 Security Design

Security implements Chapter 3 constraints: **RBAC**, **MFA for privileged roles**, **strong logging**, **encryption in transit**, and **resilient operations** (ISO/IEC, 2011; Sommerville, 2016).

4.9.1 Physical Security

- **Data centre:** Provider controls (access, CCTV, environmental, power) for cloud region hosting core data.
- **Branches:** Locked communications/store rooms; **secured** tablet charging; **privacy screens** on customer-facing desks; **shred** superseded paper PII after verified digitisation.

4.9.2 Network Security

- **TLS 1.3** for all browser/API traffic; **HSTS** where supported.
- **Perimeter:** WAF, **rate limits** on auth routes, **DDoS** protection per provider.
- **Segmentation:** databases in **private** subnets; admin access via **bastion**/SSO patterns; isolated **environments** (dev/stage/prod).
- **Branch to cloud:** encrypted paths (VPN or equivalent) per architecture choice.

4.9.3 Operational Security

| Control | Implementation summary |
|---------|------------------------|
| Identity | Unique accounts; **password policy**; **MFA** for executives/managers/privileged |
| Sessions | Timeout (~30 min inactivity); secure token handling |
| Lockout | After failed attempts; time-based unlock |
| Authorisation | RBAC mapped to Chapter 3 use cases; **branch scope** on data |
| Audit | Authentication, sensitive reads/writes, admin events; **retention** per legal/audit guidance (≥365 days referenced in Ch.3 for security logs) |
| Backup / DR | Daily DB backups, frequent logs where used; **restore tests**; RPO/RTO targets set with business (Chapter 3 suggested starting points) |
| Monitoring | Alerts on auth anomalies; patch cadence; incident playbooks |

**Figure 4.17** summarises layering (physical → network → operational).

---

4.10 Conclusion

Chapter 4 specified ARMS for CROCO Motors in line with the **Design Phase** structure: **system** behaviour and **proposed** context/DFD view; **three-tier software architecture**; **physical/cloud** deployment patterns; **relational** schema with **EER** notes and a **data dictionary**; **program** modularisation with **sequence** scenarios; **interface** menus, consolidated **input** and **output** coverage; **pseudo code** for assignment, inventory fulfilment, warranty compilation, and service-history retrieval; and **layered security**. The design closes the loop from Chapter 3’s **manual baseline** and **requirements** to an implementable, auditable platform consistent with Chapter 2’s **PostgreSQL-centred** feasibility decision. **Chapter 5** proceeds to implementation—coding, testing, installation, and maintenance.

---

REFERENCES

Elmasri, R. and Navathe, S.B. (2016) *Fundamentals of Database Systems*. 7th edn. Boston, MA: Pearson.

ISO/IEC (2011) *ISO/IEC 25010:2011 Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — System and software quality models*. Geneva: ISO.

Laudon, K.C. and Laudon, J.P. (2021) *Management Information Systems: Managing the Digital Firm*. Global edn. Harlow: Pearson.

PostgreSQL Global Development Group (2026) *PostgreSQL Documentation*. Available at: https://www.postgresql.org/docs/ (Accessed: 6 May 2026).

Satzinger, J.W., Jackson, R.B. and Burd, S.D. (2016) *Systems Analysis and Design in a Changing World*. 7th edn. Boston, MA: Cengage Learning.

Sommerville, I. (2016) *Software Engineering*. 10th edn. Harlow: Pearson.
