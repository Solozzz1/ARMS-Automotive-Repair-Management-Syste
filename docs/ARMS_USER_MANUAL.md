# ARMS User Manual

**Automotive Repair Management System (ARMS)** · CROCO Motors  
**Document version:** 2.5 · **May 2026**

---

## How to use this document

This manual is intended to be your **only day-to-day guide** for operating ARMS: who does what, which screen to use, what must happen before billing, and how invoices (customer receipts), warranty packs, and related data appear across the system.

Technical install steps for developers remain in the repository `README.md`. Everything else an operator, supervisor, or finance user needs should be found here.

**Conventions**

| Symbol | Meaning |
|--------|---------|
| **Bold UI labels** | Text you see on screen (tabs, buttons, field labels) |
| `monospace` | Login ids, status names, or configuration keys |
| ⚠️ | Important rule or common mistake |

---

## Table of contents

1. [Quick start](#1-quick-start)
2. [What ARMS does](#2-what-arms-does)
3. [Signing in and your account](#3-signing-in-and-your-account)
4. [Dashboard and navigation](#4-dashboard-and-navigation)
5. [Roles: who can do what](#5-roles-who-can-do-what)
6. [Customer and vehicle records](#6-customer-and-vehicle-records)
7. [Job cards and workshop operations](#7-job-cards-and-workshop-operations)
8. [Inventory and parts](#8-inventory-and-parts)
9. [**Billing, receipts, and warranty**](#9-billing-receipts-and-warranty) ← *invoices, PDFs, warranty*
10. [Analytics and compliance](#10-analytics-and-compliance) ← *KPI and CSV reports*
11. [Staff administration](#11-staff-administration)
12. [Complete repair-to-payment workflow](#12-complete-repair-to-payment-workflow)
13. [Branch access and privacy](#13-branch-access-and-privacy)
14. [Troubleshooting](#14-troubleshooting)
15. [Glossary](#15-glossary)
16. [Appendix: settings that affect billing](#16-appendix-settings-that-affect-billing)  
17. [System screenshots (figures)](#system-screenshots-figures)

---

## System screenshots (figures)

Attach **four screenshots** below when you publish this manual (Word, PDF, or thesis). Each caption describes the scenario to capture. Suggested filenames are optional helpers for your `docs/figures/` folder.

### Figure 1 — Staff sign-in and role-based operations dashboard

**Caption:** The ARMS **Staff sign in** screen and the **Operations dashboard** immediately after login, showing the signed-in user’s **role and branch**, the **Your account** panel, and the **module tabs** available for that role (for example Customer & Vehicle and Job Cards & Workshop). This illustrates how access is tailored per staff member rather than exposing the full system to every user.

*[Attach Screenshot 1 here — suggested file: `figure-01-sign-in-dashboard.png`]*

---

### Figure 2 — Customer intake and cross-branch service history

**Caption:** The **Customer & Vehicle** module with **New customer** / **New vehicle** intake fields and the **service history** timeline for an existing customer, including job status by branch and the **Invoice / warranty** column (full invoice number and total, **restricted**, or not yet billed). This scenario shows how master data and billing outcomes are linked on one customer record.

*[Attach Screenshot 2 here — suggested file: `figure-02-customer-service-history.png`]*

---

### Figure 3 — Workshop queue and job card operations

**Caption:** The **Job Cards & Workshop** module showing **Create job card**, **Assign and start**, **Move to QC pending**, **Mark completed** (with billable labor hours), **Issue parts to job**, and the **workshop dashboard** after **Load workshop dashboard**—active queue, bay utilisation, and status counts. This scenario supports daily workshop supervision and confirms job card id and status before handoff to finance.

*[Attach Screenshot 3 here — suggested file: `figure-03-workshop-dashboard.png`]*

---

### Figure 4 — Billing, customer receipt (invoice), and warranty documents

**Caption:** The **Billing & Warranty** module after a successful **Create invoice from job** and **Generate warranty pack**, with **Invoice id** and **Warranty pack id** populated and the **Invoice PDF** / **Warranty PDF** download actions visible (or a sample opened PDF showing `ARMS-INV-` line items, tax, and total). This scenario documents the financial close of a **completed** job card—the customer receipt and warranty evidence pack.

*[Attach Screenshot 4 here — suggested file: `figure-04-billing-invoice-warranty.png`]*

---

## 1. Quick start

### 1.1 Open the application

1. Open the URL provided by IT (local development: `http://localhost:5173`).
2. On the home page, click **Staff sign in**.
3. Enter your **login id** and **password**.
4. You land on the **Operations dashboard** with tabs for your role.

### 1.2 Five things every user should know

1. **Your role controls everything** — tabs, buttons, and whether you see invoice amounts in service history.
2. **Billing only starts after the job is finished** — the job card must be in status `completed` before finance can create an invoice.
3. **An invoice is the system’s customer receipt** — numbered `ARMS-INV-######`, with line items, tax, and total; download as HTML or PDF.
4. **One active invoice per job card** — only one non-void invoice at a time; void a mistaken invoice to re-bill the same job ([§9.9](#99-void-invoice-correction)).
5. **There is no public sign-up** — ask **Staff** administrators for an account.

### 1.3 “I want to…” index

| Goal | Go to section |
|------|----------------|
| Register a customer and vehicle | [§6](#6-customer-and-vehicle-records) |
| Open and assign a repair job | [§7](#7-job-cards-and-workshop-operations) |
| Finish a job so finance can bill | [§7.3](#73-job-status-lifecycle-must-read-before-billing) |
| Issue parts to a job (before billing) | [§7.5](#75-parts-issued-to-a-job-link-to-inventory) |
| Create a customer receipt (invoice) | [§9.7](#97-step-by-step-create-an-invoice-receipt) |
| Load an existing invoice for a job | [§9.7](#97-step-by-step-create-an-invoice-receipt) (**Load invoice for job**) |
| Approve or void an invoice (finance) | [§9.8](#98-approve-invoice-finance), [§9.9](#99-void-invoice-correction) |
| Print or save invoice / warranty PDF | [§9.11](#911-downloading-receipt-and-warranty-documents-pdf-and-html) |
| Generate warranty paperwork | [§9.10](#910-step-by-step-generate-warranty-evidence-pack) |
| Run a warranty claim workflow | [§9.12](#912-warranty-claims-after-the-pack) |
| Download KPI or finance CSV reports | [§10.2](#102-how-to-run-reports-and-exports) |
| Understand billing vs reporting | [§10.4](#104-billing-documents-vs-management-reports) |
| See past invoices on a customer | [§6.5](#65-service-history-and-billing-visibility) |
| Add a new staff login | [§11](#11-staff-administration) |
| Reset a forgotten password | [§3.3](#33-forgot-password-and-reset) |

---

## 2. What ARMS does

ARMS supports CROCO Motors **multi-branch** workshop operations:

```mermaid
flowchart LR
  A[Customer & Vehicle] --> B[Job Card / Workshop]
  B --> C[Parts & Inventory]
  B --> D[Job Completed]
  D --> E[Invoice / Receipt]
  E --> F[Warranty Pack]
  F --> G[Warranty Claim optional]
  E --> H[Service History]
  B --> H
  E --> I[Analytics KPIs]
```

| Stage | Module | Outcome |
|-------|--------|---------|
| Intake | Customer & Vehicle | Customer id, vehicle id, branch |
| Work in progress | Job Cards & Workshop | Tracked repair with status, bay, technician |
| Parts | Inventory & Parts | Stock, transfers, issues to jobs |
| Financial close | **Billing & Warranty** | Invoice (receipt), warranty evidence |
| Oversight | Analytics / Compliance | KPIs, audit, release gates |

---

## 3. Signing in and your account

### 3.1 Sign in

- Path: home → **Staff sign in** or `/#/login`.
- Use the **login id** and **password** issued by an administrator.
- Successful sign-in stores a secure session token and opens `/#/dashboard/...`.

*(See **Figure 1** in [System screenshots](#system-screenshots-figures).)*

### 3.2 Change password (signed in)

1. On the dashboard, open the **Your account** panel.
2. Enter **current password**, **new password**, **confirm new password**.
3. Click **Change password**.

### 3.3 Forgot password and reset

1. From login, open **Forgot password**.
2. Enter your **login id**.
3. If a **recovery email** is on your account and the server has mail configured, you receive a link to `/#/reset-password?token=...`.
4. Otherwise, ask an administrator (**Staff** tab) to **Set temporary password** or **Send password reset**.

### 3.4 Sign out

Use **Sign out** in the **Your account** panel. You must sign in again to access data.

---

## 4. Dashboard and navigation

### 4.1 Layout

After sign-in you see:

1. **Header** — your role (e.g. Service Manager) and **branch id**.
2. **Your account** — password change, sign out (and sign-in if needed).
3. **Module tabs** — only modules your role may access.
4. **Active panel** — forms and tables for the selected module.

### 4.2 Module tabs (in order)

| Tab | Module id in URL |
|-----|------------------|
| Customer & Vehicle | `customerVehicle` |
| Job Cards & Workshop | `jobWorkshop` |
| Inventory & Parts | `inventory` |
| Billing & Warranty | `billing` |
| Analytics | `analytics` |
| Compliance | `compliance` |
| Staff | `staffAccounts` |

The address bar uses hash routes, for example: `/#/dashboard/billing`.

### 4.3 Messages

- **Success** (green): action completed; note any new **id** shown (job card id, invoice id).
- **Error** (red): read the message—it often states the missing prerequisite (e.g. job not completed).
- **Hints** (grey): role-specific guidance at the top of each module.

---

## 5. Roles: who can do what

### 5.1 Role descriptions

| Role | Typical responsibility |
|------|------------------------|
| `service_advisor` | Customer/vehicle intake, create job cards |
| `service_manager` | Assign jobs, workshop oversight, may create invoices |
| `technician` | Execute work, move jobs to in progress |
| `parts_team` | Stock, transfers, parts to jobs |
| `finance` | Invoices, warranty packs, financial KPIs |
| `finance_approver` | Same as finance plus warranty claim approve/reject |
| `executive` | Analytics, compliance summaries |
| `admin` | Branch staff administration |
| `system_supervisor` | Organization-wide staff administration |

### 5.2 Module access (view)

| Module | Roles |
|--------|-------|
| Customer & Vehicle | All roles |
| Job Cards & Workshop | All roles |
| Inventory & Parts | parts_team, service_manager, service_advisor, admin, executive, system_supervisor |
| **Billing & Warranty** | finance, finance_approver, executive, service_manager, admin, system_supervisor |
| Analytics | executive, service_manager, finance, finance_approver, admin, system_supervisor |
| Compliance | executive, service_manager, finance_approver, admin, system_supervisor |
| Staff | admin, system_supervisor |

### 5.3 Key actions (create / change data)

| Action | Who |
|--------|-----|
| Create customer / vehicle | service_advisor, service_manager, admin, system_supervisor |
| Create / assign job card | service_advisor, service_manager, admin, system_supervisor |
| Move job to **in progress** | service_manager, technician, admin, system_supervisor |
| Move job to **QC pending** / **Mark completed** | service_manager, technician, admin, system_supervisor (see [§7.3](#73-job-status-lifecycle-must-read-before-billing)) |
| Issue parts to job (workshop panel) | parts_team, service_manager, admin, system_supervisor (job must be in allowed status) |
| Create invoice / warranty pack | finance, finance_approver, service_manager, admin, system_supervisor |
| **Approve invoice** (status `approved`) | finance, finance_approver, admin, system_supervisor |
| Approve / reject warranty **claim** | finance, finance_approver, admin, system_supervisor |
| Manage staff accounts | admin, system_supervisor |

---

## 6. Customer and vehicle records

### 6.1 Create a customer

**Who:** service_advisor, service_manager (and admins).

1. Open **Customer & Vehicle**.
2. **New customer:** choose **Branch**, **Full name**, **Phone**, optional **Email**.
3. Click **Create customer**.
4. **Record the customer id** shown in the success message.

### 6.2 Register a vehicle

1. **New vehicle:** enter **Customer id**, **Branch**, **Registration plate**, **Make**, **Model**, optional **VIN** / **Year**.
2. Click **Create vehicle**.
3. **Record the vehicle id** and plate—they are used on job cards.

### 6.3 Search and open a profile

- **Cross-branch customer search:** name or phone → **Search**.
- **Retrieve customer record:** enter **Customer id** → **Load full customer** (lists vehicles on file).

### 6.4 Cross-branch profile and history

- **Load cross-branch profile** — all branches where the customer has records.
- **Load customer service history** / **Load vehicle service history** — timeline of jobs (and billing summary where permitted—see [§13](#13-branch-access-and-privacy)).

### 6.5 Service history and billing visibility

Service history shows every job card for that customer (all branches, when you have access to the customer). The **Invoice / warranty** column behaves as follows:

| What you see | Meaning |
|--------------|---------|
| `ARMS-INV-000042 (125.50)` | Full invoice number and total—you may open **Billing & Warranty** for documents |
| `Invoice (restricted)` | A invoice exists for that job at another branch; your role cannot see amounts |
| `—` | No invoice yet for that job |

Finance roles with organization-wide billing access see totals across branches; branch-scoped staff see full detail only for invoices at their home branch (or branches they are allowed to view).

*(See **Figure 2** in [System screenshots](#system-screenshots-figures).)*

---

## 7. Job cards and workshop operations

### 7.1 Create a job card

**Who:** service_advisor, service_manager.

1. Open **Job Cards & Workshop**.
2. **Create job card:** **Customer id**, **Vehicle plate** (must exist), **Priority**, **Complaint**.
3. Click **Create job card**.
4. **Record the job card id** and card number from the message.

### 7.2 Assign, progress work, and close the job

1. **Assign and start:** enter **Job card id**, **Technician id**, **Bay number** (use **Load technician and bay suggestions** for hints).
2. Click **Assign** (intake/manager roles).
3. Click **Move to in progress** (manager, technician, or admin)—job status becomes `in_progress`.
4. When work is ready for quality check, click **Move to QC pending** (`qc_pending`).
5. Enter **Billable labor hours (on complete)** (for example `2` or `1.5`)—used on the invoice labor line when you complete the job. If left blank at completion, the server uses `BILLING_LABOR_HOURS_DEFAULT` from configuration.
6. Click **Mark completed**—job status becomes `completed` and finance may create an invoice.

⚠️ You must follow the allowed status order in [§7.3](#73-job-status-lifecycle-must-read-before-billing). You cannot skip from `open` directly to `completed`.

### 7.3 Job status lifecycle (must read before billing)

The system enforces a **strict state machine**. Billing is blocked until status is **`completed`**.

```mermaid
stateDiagram-v2
  [*] --> open
  open --> assigned: Assign
  open --> cancelled
  assigned --> in_progress: Start work
  assigned --> on_hold
  assigned --> cancelled
  in_progress --> on_hold
  in_progress --> qc_pending: Send to QC
  in_progress --> cancelled
  on_hold --> assigned
  on_hold --> in_progress
  qc_pending --> completed: Pass QC
  qc_pending --> in_progress: Rework
  completed --> [*]: Ready for invoice
```

| Status | Meaning for billing |
|--------|---------------------|
| `open` / `assigned` / `in_progress` / `on_hold` / `qc_pending` | **Cannot** create invoice |
| `completed` | **Only** status that allows invoice creation |
| `cancelled` | No invoice |

**Allowed transitions (system rules)**

| From | To |
|------|-----|
| `open` | `assigned`, `cancelled` |
| `assigned` | `in_progress`, `on_hold`, `cancelled` |
| `in_progress` | `on_hold`, `qc_pending`, `cancelled` |
| `on_hold` | `assigned`, `in_progress`, `cancelled` |
| `qc_pending` | `completed`, `in_progress` |
| `completed` | *(none)* |

⚠️ **Finance users:** If **Create invoice from job** fails with *“Invoice can only be generated from a completed job card”*, the workshop has not closed the job—return the job card id to the service manager.

### 7.4 Workshop dashboard

- Choose **Dashboard branch** and **Job sample limit**.
- **Search job cards** — by card number or complaint; **click a search result** to copy that **job card id** into the assign/complete fields.
- **Load workshop dashboard** — active queue, bay utilisation, technician load, status counts.
- Optional: **Live refresh** for periodic updates.

Use this to find **job card id** and confirm status before billing.

*(See **Figure 3** in [System screenshots](#system-screenshots-figures).)*

### 7.5 Parts issued to a job (link to inventory)

Parts consumed on a job should be recorded **before** the job is marked `completed`, so they appear on the customer invoice (see [§9.3](#93-how-parts-and-labor-appear-on-the-invoice)).

**Who:** parts_team, service_manager, admin, system_supervisor (via the workshop panel).

1. Ensure **Job card id** is set (same field as assign/complete).
2. Enter **Part id** from **Inventory & Parts** (create part and stock first if needed).
3. Enter **Quantity to issue**.
4. Click **Issue part to job**.

Parts may be issued while the job is `assigned`, `in_progress`, `on_hold`, or `qc_pending`. Stock is reduced at the job’s branch. Each issued part becomes its own **parts** line on the invoice (quantity × unit cost, plus optional markup—see [§16](#16-appendix-settings-that-affect-billing)).

---

## 8. Inventory and parts

**Who (write):** parts_team, service_manager, admin, system_supervisor.

### 8.1 Catalog and stock

1. **Create part** — part number, name.
2. **Upsert stock** — part id, branch, quantity, reorder level.
3. **Refresh inventory** — view grid; low-stock rows are highlighted.

### 8.2 Inter-branch transfers

1. **Request transfer** — source branch, destination branch, part id, quantity.
2. **Approve** → **Complete** (authorized roles).
3. Track status in **Transfer pipeline**.

### 8.3 Low-stock alerts

- Banner shows SKUs below reorder level.
- **Email low-stock digest** (if mail is configured on the server).

---

## 9. Billing, receipts, and warranty

This section is the **authoritative guide** to how money-related documents are produced, stored, and viewed in ARMS.

### 9.1 Terminology: receipt vs invoice

| Term in dealership language | In ARMS |
|----------------------------|---------|
| Customer receipt / tax invoice | **Invoice** — document number `ARMS-INV-######` |
| Warranty submission pack | **Warranty package** — reference `ARMS-WAR-######` |
| Warranty decision record | **Warranty claim** (optional workflow after pack) |

ARMS does not use a separate “receipt” entity. The **invoice PDF/HTML is what you give the customer** as the official itemized bill.

### 9.2 Who handles billing

| Task | Primary role | Also allowed |
|------|--------------|--------------|
| Confirm job is `completed` | service_manager | technician, admin |
| Create invoice | finance | finance_approver, service_manager, admin, system_supervisor |
| Generate warranty pack | finance | same as above |
| Approve invoice (`issued` → `approved`) | finance | finance_approver, admin, system_supervisor |
| Download PDF/HTML | Anyone with **Billing** tab access | |
| Approve/reject warranty claim | finance_approver | finance, admin, system_supervisor |
| View invoice totals in service history | finance (org-wide) | branch finance rules for others |

⚠️ **`executive`** may open **Billing & Warranty** for context but **cannot** create invoices, warranty packs, or approve invoices in the UI (read-only for that module).

### 9.3 How parts and labor appear on the invoice

When an invoice is created from a **completed** job card, the system builds line items from workshop data:

| Line type | Description | Amount source |
|-----------|-------------|---------------|
| `labor` | Labor | **Billable labor hours** captured when the job was marked `completed` (workshop field), or `BILLING_LABOR_HOURS_DEFAULT` if none was set × `BILLING_LABOR_RATE_PER_HOUR` |
| `parts` | One line per **part issued to the job** | Quantity issued × part **unit cost** from the catalog × (1 + `BILLING_PARTS_MARKUP_PERCENT` ÷ 100) |

If no parts were issued to the job, the invoice contains **only the labor line** (no empty parts lump sum).

**Tax:** `BILLING_TAX_RATE_PERCENT` is applied to the subtotal (sum of all line totals).

⚠️ **Process tip:** Issue all parts in **Job Cards & Workshop** ([§7.5](#75-parts-issued-to-a-job-link-to-inventory)) before **Mark completed**, then verify totals on the invoice PDF before handing it to the customer.

### 9.4 Prerequisites checklist (before creating an invoice)

Use this checklist every time:

- [ ] Customer and vehicle exist and match the job.
- [ ] Job card id is correct (from workshop search or dashboard).
- [ ] Job status is **`completed`** (not in progress or QC only).
- [ ] No **active** invoice for this job (**Load invoice for job** should show none, or you plan to void an existing invoice first — [§9.9](#99-void-invoice-correction)).
- [ ] You are signed in with a role that can **write** billing (e.g. finance).
- [ ] You have access to the job’s **branch** (finance org-wide roles can bill across branches).

### 9.5 Billing & Warranty screen reference

Open the **Billing & Warranty** tab on the dashboard. The panel is grouped as follows.

**Invoice and warranty pack** (fields and actions)

| UI element | Purpose |
|------------|---------|
| **Job card id (completed)** | Same id as **Job Cards & Workshop**; required to create or load billing for a job |
| **Invoice id** | Numeric id returned when an invoice is created or loaded; needed for downloads and warranty |
| **Warranty pack id** | Filled after **Generate warranty pack**; needed for warranty documents and claims |
| **Load invoice for job** | Loads the **active** (non-void) invoice for the job id, plus warranty pack and claim ids when they exist |
| **Load invoice detail** | Refreshes the detail table for the current **Invoice id** (status, lines, totals) |
| **Create invoice from job** | Creates `ARMS-INV-######` from a **completed** job (disabled for executives) |
| **Generate warranty pack** | Builds `ARMS-WAR-######` from the current invoice (not on void invoices) |
| **Approve invoice (finance)** | Sets status `approved` (enabled only while status is `issued`) |
| **Void invoice (correction)** | Sets status `void`; then you may create a new invoice for the same job |
| **Invoice HTML / Invoice PDF** | Customer receipt — PDF is the file to print or archive |
| **Warranty HTML / Warranty PDF** | Internal / OEM warranty evidence file |

After **Load invoice detail** or a successful create/load, a **detail panel** shows invoice number, **status**, total, and a line-item table (labor and parts).

**Invoice statuses**

| Status | Meaning | Typical next step |
|--------|---------|-------------------|
| `issued` | Invoice created; totals fixed | Deliver PDF to customer; optional **Approve** |
| `approved` | Finance sign-off recorded | Warranty pack / period-close reporting |
| `void` | Cancelled for correction | **Create invoice from job** again on the same job card |

**Warranty claim workflow** (visible when your role can write billing and advance claims)

| Button | When to use |
|--------|-------------|
| **Submit warranty claim** | Once per pack; starts at `submitted` |
| **Mark under review** | From `submitted` |
| **Withdraw claim** | From `submitted` |
| **Approve claim** / **Reject claim** | From `under_review`; reject needs **Rejection reason** |

**Executive** users: can **load** and **download** documents and see claim status read-only; cannot create invoices, packs, or move claims.

### 9.6 End-to-end billing flow (system)

```mermaid
sequenceDiagram
  participant W as Workshop
  participant ARMS as ARMS API
  participant F as Finance user
  participant C as Customer

  W->>ARMS: Job card → completed
  F->>ARMS: Create invoice from job card id
  ARMS->>ARMS: Validate completed + no duplicate
  ARMS->>ARMS: Build lines, tax, total
  ARMS-->>F: Invoice id + ARMS-INV-number
  F->>ARMS: Download Invoice PDF
  F->>ARMS: Approve invoice (optional finance sign-off)
  F->>C: Deliver receipt (PDF/print)
  F->>ARMS: Generate warranty pack from invoice
  ARMS-->>F: ARMS-WAR-number + evidence
  F->>ARMS: Optional warranty claim workflow
```

### 9.7 Step-by-step: create an invoice (receipt)

**Module:** **Billing & Warranty**  
**Who:** finance, finance_approver, service_manager, admin, system_supervisor (not `executive`)

1. Sign in and open **Billing & Warranty**.
2. Confirm with workshop that the job card is **`completed`**.
3. In **Invoice and warranty pack**, enter **Job card id (completed)** — use the numeric id from **Job Cards & Workshop** (search, dashboard, or click a search result), not only the card number.
4. Optional: click **Load invoice for job** if an invoice may already exist—it fills **Invoice id** and **Warranty pack id** when present.
5. Click **Create invoice from job** (skip if load found an existing invoice).
6. On success:
   - Message shows **`Invoice ARMS-INV-###### created`**.
   - **Invoice id** field fills automatically—keep it for downloads and warranty.
7. Verify line items and totals by downloading **Invoice HTML** or **Invoice PDF** ([§9.11](#911-downloading-receipt-and-warranty-documents-pdf-and-html)).

**What the system creates**

| Field | Example | Notes |
|-------|---------|-------|
| Invoice number | `ARMS-INV-000012` | Shown to customer |
| Status | `issued` (then `approved` or `void`) | See [§9.9](#99-void-invoice-correction) to void and re-issue |
| Branch | Job’s branch | Printed on document |
| Customer / vehicle | From job | On PDF header |
| Subtotal / tax / total | Calculated | See appendix for formulas |

**If creation fails**

| Error message (typical) | What to do |
|-------------------------|------------|
| Invoice can only be generated from a **completed** job card | Complete job in workshop ([§7.3](#73-job-status-lifecycle-must-read-before-billing)) |
| Invoice **already exists** for job card X | **Load invoice for job**; use existing **Invoice id**, or **void** then create again ([§9.9](#99-void-invoice-correction)) |
| Job card not found | Check id; verify branch access |
| Forbidden / 403 | Your role cannot bill that branch—use finance org-wide account or branch finance user |

### 9.8 Approve invoice (finance)

After reviewing the receipt, finance may record formal approval in ARMS:

1. Ensure **Invoice id** is set.
2. Click **Approve invoice (finance)** (visible to finance, finance_approver, admin, system_supervisor).
3. On success, the invoice **status** becomes `approved` (audit event `invoice_approved`).

This does not change line totals; it records that finance signed off the bill. Create the invoice first; you cannot approve before issuance.

### 9.9 Void invoice (correction)

When an invoice was issued in error, finance may void it and re-issue from the same completed job card:

1. Ensure **Invoice id** is set and the detail panel shows status `issued` or `approved`.
2. Click **Void invoice (correction)** (same roles as approve: finance, finance_approver, admin, system_supervisor).
3. On success, status becomes `void` (audit event `invoice_voided`).
4. Use **Create invoice from job** again for the same job card to issue a replacement invoice.

**Restrictions:** void is blocked while a warranty claim on that invoice is `submitted` or `under_review`. You cannot generate a warranty pack for a void invoice. **Load invoice for job** returns only the active (non-void) invoice for a job.

### 9.10 Step-by-step: generate warranty evidence pack

**Prerequisite:** Invoice exists for the job (status `issued` or `approved`, not `void`).

1. Ensure **Invoice id** is set (from [§9.7](#97-step-by-step-create-an-invoice-receipt) or **Load invoice for job**).
2. Click **Generate warranty pack**.
3. On success:
   - Message: **`Warranty pack ARMS-WAR-###### generated`**.
   - **Warranty pack id** field updates.
4. The pack stores structured **evidence** (job, customer, vehicle, invoice lines, checklist) for warranty submission.

**One warranty pack per invoice**—duplicate generation is rejected.

### 9.11 Downloading receipt and warranty documents (PDF and HTML)

Still in **Billing & Warranty**, use the document buttons:

| Button | Output | Use |
|--------|--------|-----|
| **Invoice HTML** | Browser-viewable receipt | Quick review |
| **Invoice PDF** | PDF file `invoice-{id}.pdf` | **Customer receipt** — print or save |
| **Warranty HTML** | Evidence summary | Internal review |
| **Warranty PDF** | PDF file `warranty-{id}.pdf` | Warranty file / archive |

**PDF contents (invoice)**

- Branch name and code  
- Customer name and phone  
- Vehicle registration, make, model  
- Job card reference  
- Line items: type, description, quantity, unit price, line total  
- Subtotal, tax rate, tax amount, **grand total**  
- Generation timestamp  

Give the customer the **Invoice PDF** (and your dealership’s payment instructions outside ARMS if applicable). ARMS records issuance in the audit log; it does not process card/cash payments in the current release.

*(See **Figure 4** in [System screenshots](#system-screenshots-figures).)*

### 9.12 Warranty claims (after the pack)

A **warranty claim** is a separate approval workflow tied to a warranty pack. It is used when a pack must be **submitted, reviewed, approved, or rejected**.

**Step-by-step (Billing & Warranty panel)**

1. Complete [§9.10](#910-step-by-step-generate-warranty-evidence-pack) so **Warranty pack id** is set.
2. Click **Submit warranty claim** (once per pack). **Warranty claim id** fills; status is `submitted`.
3. Click **Mark under review** when the pack is ready for finance review.
4. Finance: click **Approve claim** or **Reject claim**. For reject, enter **Rejection reason** first.
5. Optional: **Withdraw claim** from `submitted` if the submission should be cancelled.
6. Download **Warranty PDF** again to include resolved claim status on the document when applicable.

**Statuses and flow**

```mermaid
stateDiagram-v2
  [*] --> submitted
  submitted --> under_review
  submitted --> withdrawn
  under_review --> approved
  under_review --> rejected
```

| Transition | Who may perform |
|------------|-----------------|
| → `under_review`, → `withdrawn` | service_manager, finance, finance_approver, admin, system_supervisor |
| → `approved`, → `rejected` | finance, finance_approver, admin, system_supervisor |

**Rejecting** requires a **rejection reason**.

In the **Billing & Warranty** panel, after a warranty pack exists, users with billing write access see **Warranty claim workflow** buttons (submit, under review, withdraw, approve, reject). **Executive** accounts see claim status read-only when a claim is loaded. Approved/rejected claims appear on warranty PDFs when present.

### 9.13 Where billing data appears elsewhere

| Location | What you see |
|----------|--------------|
| **Billing & Warranty** | Create invoice, warranty pack, download documents |
| **Customer & Vehicle → service history** | Per job: invoice number + total, or “restricted” |
| **Analytics** | Invoice turnaround minutes, warranty rejection %, invoices issued counts |
| **Compliance → audit** (admins) | Events `invoice_issued`, `warranty_package_generated`, `warranty_claim_*` |

### 9.14 Billing responsibilities (RACI summary)

| Step | Service advisor | Service manager | Technician | Parts | Finance |
|------|-----------------|-----------------|------------|-------|---------|
| Customer / vehicle intake | **R** | A | | | I |
| Create job card | **R** | A | I | I | I |
| Assign / progress / QC | I | **R** | **R** | I | I |
| Issue parts to job | I | A | I | **R** | I |
| Mark job `completed` | I | **R** | **R** | | I |
| Create invoice (receipt) | | I | | | **R** |
| Approve / void invoice | | I | | | **R** |
| Warranty pack & claim | | I | | | **R** |
| Customer / warranty PDF | | I | | | **R** |
| KPI & finance CSV reports | | I | | | **R** / executive |

*R = responsible, A = accountable, I = informed*

---

## 10. Analytics and compliance

This section covers **management reporting** (KPIs and CSV exports). It does **not** produce customer-facing PDF receipts—that is always [§9 Billing](#9-billing-receipts-and-warranty).

### 10.1 Who can use Analytics

| Role | Analytics tab | Typical use |
|------|---------------|-------------|
| executive | Yes | Dashboard KPIs, branch comparison, CSV exports |
| service_manager | Yes | Workshop and billing KPIs for their scope |
| finance, finance_approver | Yes | Period close, invoice register, revenue summary |
| admin, system_supervisor | Yes | Org-wide reporting |
| service_advisor, technician, parts_team | No | Use workshop or billing modules instead |

Branch-scoped roles see **one branch** in comparisons; org-wide roles see **all branches**.

### 10.2 How to run reports and exports

**Module:** **Analytics** (dashboard tab)  
**Output formats:** on-screen KPIs, charts, and **CSV downloads** (open in Excel or similar). There is **no PDF export** in Analytics.

**Before you start**

1. Sign in with a role that includes the **Analytics** tab.
2. Open **Analytics** — an initial KPI snapshot loads automatically when the tab opens.
3. Optional filters (apply before load or download):
   - **Branch id filter** — leave empty for all branches (if your role allows), or enter e.g. `1` for HQ only.
   - **From** / **To** — ISO dates such as `2026-01-01` and `2026-05-31` to limit jobs and invoices in the sample.

**Step-by-step: refresh KPIs on screen**

1. Set filters if needed.
2. Click **Load KPI snapshot** to refresh numbers and the branch comparison charts.
3. Read the summary strip (cycle time, bay utilisation, stock-out rate, parts billing coverage, warranty reject %, invoice turnaround, etc.).
4. Scroll to **metric definitions** for what each KPI means.

**Step-by-step: export KPI snapshot (CSV)**

1. Set the same **Branch id**, **From**, and **To** filters you want in the file.
2. Click **Download KPI snapshot (CSV)**.
3. Save the downloaded file; it contains one row of KPI values for the filter window.

**Step-by-step: export invoice register (CSV)**

Use this for **finance reconciliation** and audit of individual invoices (not for re-printing customer receipts).

1. Set date range (and branch if needed).
2. Click **Download invoice register (CSV)**.
3. The file lists invoice-level and line-level detail for invoices **issued** in the filter window (invoice number, job, branch, status, amounts, dates).

**Step-by-step: export revenue summary (CSV)**

Use this for **totals by branch** (counts and sum of subtotal, tax, total).

1. Set date range (and branch if needed).
2. Click **Download revenue summary (CSV)**.
3. Open in a spreadsheet for management or period-close packs.

**If a download fails**

- Confirm dates are valid ISO format (`YYYY-MM-DD`).
- Widen the date range or clear branch filter if the sample is empty.
- Ensure you are still signed in; retry **Load KPI snapshot** first.
- Customer PDFs are **not** downloaded from this tab—use **Billing & Warranty** ([§9.11](#911-downloading-receipt-and-warranty-documents-pdf-and-html)).

### 10.3 Live KPI mode (optional)

1. In **Analytics**, check **Near real-time KPI refresh**.
2. KPI figures update from a live stream while the tab stays open; branch comparison refreshes on an interval.
3. Use for workshop floor displays or monitoring during busy periods—not required for normal month-end reporting.
4. Uncheck the box to stop live updates.

### 10.4 Billing documents vs management reports

| Need | Where to go | What you get |
|------|-------------|--------------|
| Customer receipt / tax invoice for one job | **Billing & Warranty** | **Invoice PDF** or HTML ([§9.11](#911-downloading-receipt-and-warranty-documents-pdf-and-html)) |
| Warranty evidence for one invoice | **Billing & Warranty** | **Warranty PDF** or HTML |
| List of all invoices in a period | **Analytics** | **Download invoice register (CSV)** |
| Revenue totals by branch | **Analytics** | **Download revenue summary (CSV)** |
| Workshop performance KPIs | **Analytics** | On-screen KPIs or **Download KPI snapshot (CSV)** |

### 10.5 Compliance (governance)

- **Load release gates and posture** — implementation readiness indicators.
- **Audit trail** (admin / system_supervisor only) — investigate `invoice_issued` and related events.

---

## 11. Staff administration

**Who:** `admin` (branch), `system_supervisor` (organization).

### 11.1 Create a user

1. **Staff** → enter login id, password, role, branch, optional recovery email.
2. **Create user**.

### 11.2 Maintain users

| Action | When to use |
|--------|-------------|
| **Save recovery email** | Enable self-service password reset |
| **Send password reset** | Email link (needs SMTP) |
| **Set temporary password** | User locked out |
| **Deactivate** | Leave without deleting |
| **Delete** | Permanent removal (cannot delete last system_supervisor) |

**Elevated roles** (`system_supervisor`, `admin`, `finance_approver`) can only be assigned by a **system_supervisor**.

---

## 12. Complete repair-to-payment workflow

Use this as a **single checklist** from arrival to customer receipt.

### Phase A — Intake (service advisor)

1. **Customer & Vehicle:** create or find customer; register vehicle if new.  
2. Note **customer id**, **vehicle plate**.  
3. **Job Cards & Workshop:** **Create job card** with complaint and priority.  
4. Note **job card id**.

### Phase B — Workshop (manager / technician)

5. **Assign** technician and bay.  
6. **Move to in progress** when work starts.  
7. **Move to QC pending** when work is ready for inspection.  
8. **Issue parts to job** in **Job Cards & Workshop** for every part used ([§7.5](#75-parts-issued-to-a-job-link-to-inventory))—do this **before** completion so parts lines appear on the invoice.  
9. Enter **Billable labor hours (on complete)** and click **Mark completed** when QC passes ([§7.3](#73-job-status-lifecycle-must-read-before-billing)).  
10. Communicate **job card id** and “ready for billing” to finance.

### Phase C — Billing (finance)

11. **Billing & Warranty:** enter **job card id** → optional **Load invoice for job** → **Create invoice from job** (if none exists).  
12. Review line items and totals; **Invoice PDF** → print or send to customer (**receipt**).  
13. Optional: **Approve invoice (finance)** after internal review ([§9.8](#98-approve-invoice-finance)).  
14. **Generate warranty pack** from invoice ([§9.10](#910-step-by-step-generate-warranty-evidence-pack)).  
15. **Warranty PDF** for warranty file / OEM process ([§9.11](#911-downloading-receipt-and-warranty-documents-pdf-and-html)).  
16. Optional: warranty claim submission and approval ([§9.12](#912-warranty-claims-after-the-pack)).

### Phase D — Record (any authorized role)

17. **Customer & Vehicle → service history:** confirm job shows invoice number and total (or restricted per branch rules).  
18. **Analytics:** optional invoice register / revenue CSV exports for period close ([§10.2](#102-how-to-run-reports-and-exports)).  
19. File documents per dealership policy.

---

## 13. Branch access and privacy

### 13.1 Home branch

Every user has a **home branch** on the dashboard. Many writes default to that branch.

### 13.2 Billing visibility

| Role type | Invoice detail in service history |
|-----------|-----------------------------------|
| finance, finance_approver, executive, admin, system_supervisor | Org-wide billing purpose—see totals across branches (subject to deployment) |
| service_manager | May create/view billing for permitted branches |
| service_advisor, technician, parts_team | Often see **Invoice (restricted)** for other branches’ jobs |

“Restricted” means an invoice exists but your branch scope hides the amount—not that billing failed.

### 13.3 Cross-branch jobs

Job cards belong to one branch. The invoice is issued at **that job’s branch**. Finance with org-wide access may create documents for jobs at other branches; branch-scoped users cannot.

---

## 14. Troubleshooting

### 14.0 Development accounts (local setup only)

These logins are created by IT during environment setup (`npm run bootstrap` / `ensure-super-admin` / `ensure-branch-admin` in the developer README). They are **not** end-customer accounts.

| Login id (default) | Role | Typical use |
|--------------------|------|-------------|
| `super-admin` | `system_supervisor` | Create staff logins for all branches; org-wide Staff tab |
| `branch-admin` | `admin` | Branch-scoped staff and operations |

Passwords are set only in `backend/.env` (`ARMS_SUPER_ADMIN_PASSWORD`, `ARMS_BRANCH_ADMIN_PASSWORD`, minimum 8 characters). Never share or commit passwords.

### 14.1 Authentication

| Problem | What you see | Solution |
|---------|--------------|----------|
| API unreachable on sign-in | “Could not connect to the API” or “API is not reachable”; Sign in disabled while checking | Backend not running or wrong proxy. From repo root run `npm run dev`. If you start only the SPA, start the API first and align `VITE_DEV_PROXY_TARGET` with the API port |
| Wrong password or login id | “Invalid login id or password” (HTTP 401) | Use exact login id (`super-admin`, not the role name). Reset via `npm run ensure-super-admin -- --force` (IT) or branch admin |
| Account never created | 401 after API is healthy | Set `ARMS_SUPER_ADMIN_PASSWORD` in `backend/.env` and run `npm run ensure-super-admin -- --force` |
| Missing module tab | Signed in but no tab | Role has no access—request role change from `system_supervisor` or branch `admin` |

### 14.2 Billing-specific

| Problem | Solution |
|---------|----------|
| Cannot create invoice | Job must be `completed`; check status in workshop dashboard; `executive` cannot create invoices |
| Invoice already exists | Click **Load invoice for job** or use existing **Invoice id**; download PDF again—do not create again |
| Wrong total on receipt | Labor: verify **Billable labor hours** at completion; parts: verify parts were **issued to job** before completion and catalog **unit cost**; then check [§16](#16-appendix-settings-that-affect-billing). Totals are fixed at invoice creation—**void** the invoice and create a new one for the same job ([§9.9](#99-void-invoice-correction)) if correction is needed |
| Parts missing on invoice | Parts were not issued to the job before **Mark completed**—issue parts on a new job or adjust process; existing invoice lines are not rebuilt automatically |
| Cannot download PDF | Check invoice id; ensure billing tab access; try HTML first |
| Need to void and re-bill | Void invoice (finance), then create invoice from same completed job again |
| Void blocked | Resolve or withdraw active warranty claim (`submitted` / `under_review`) first |
| Analytics empty or CSV fails | Widen date range; confirm branch id; ensure jobs completed and invoices exist; check signed-in role; click **Load KPI snapshot** if auto-load failed |
| “Restricted” in history | Normal for cross-branch viewers; use finance login for totals |
| Warranty pack fails | Create invoice first; one pack per invoice |

### 14.3 Workshop / billing handoff

| Problem | Solution |
|---------|----------|
| Finance has job id but billing fails | Status not `completed`—manager must close job |
| Customer says wrong vehicle on receipt | Invoice pulls job’s vehicle—verify job card linkage at intake |

---

## 15. Glossary

| Term | Definition |
|------|------------|
| **Invoice** | Official ARMS bill / customer receipt (`ARMS-INV-*`) |
| **Warranty package** | Evidence bundle for warranty (`ARMS-WAR-*`) |
| **Warranty claim** | Approval workflow on a package |
| **Job card** | Digital work order for one repair visit |
| **Completed** | Job status required before invoicing |
| **Branch** | Dealership location; scopes data and billing visibility |
| **Line item** | Single row on invoice (labor, parts, other) |
| **Restricted** | Billing data exists but hidden by branch policy |

---

## 16. Appendix: settings that affect billing

Configured in `backend/.env` (operators: ask IT; do not edit without approval):

| Setting | Default (example) | Effect on receipt |
|---------|-------------------|-------------------|
| `BILLING_LABOR_HOURS_DEFAULT` | `1` | Labor **quantity** when workshop leaves billable hours blank at completion |
| `BILLING_LABOR_RATE_PER_HOUR` | `75` | Labor **unit price** |
| `BILLING_PARTS_MARKUP_PERCENT` | `0` | Markup on each parts line: unit cost × (1 + markup ÷ 100) per issued part |
| `BILLING_TAX_RATE_PERCENT` | `15` | Tax on subtotal |

**Formula**

1. Labor line total = billable hours (from job completion or default) × `BILLING_LABOR_RATE_PER_HOUR`  
2. Each parts line total = quantity issued × part unit cost × (1 + `BILLING_PARTS_MARKUP_PERCENT` ÷ 100)  
3. Subtotal = sum of all line totals  
4. Tax = subtotal × (`BILLING_TAX_RATE_PERCENT` ÷ 100)  
5. **Total = subtotal + tax** (shown on PDF)

Mail-related: `ARMS_PUBLIC_APP_URL`, `ARMS_SMTP_*` (password reset only—not invoice email in base UI).

---

## Document control

| Version | Date | Summary |
|---------|------|---------|
| 1.0 | May 2026 | Initial manual |
| 2.0 | May 2026 | Standalone operator guide; full billing/receipt/warranty chapter; job lifecycle for billing; branch visibility |
| 2.1 | May 2026 | Four figure captions and screenshot placeholders for final documentation |
| 2.2 | May 2026 | Workshop QC/complete, billable labor hours, issue parts to job; invoice lines from issued parts + labor; invoice approval; finance CSV exports; executive billing read-only; updated repair-to-payment workflow and troubleshooting |
| 2.3 | May 2026 | Development accounts (super-admin, branch-admin); sign-in troubleshooting (API unreachable vs invalid credentials) |
| 2.4 | May 2026 | Void invoice and re-issue; billing claim UI documented; analytics CSV vs billing PDF clarified |
| 2.5 | May 2026 | Billing screen reference; step-by-step reports/exports; expanded warranty claim and PDF vs CSV guidance |

---

*This manual describes ARMS as implemented in the CROCO Motors gamu repository. For installation and developer setup, see `README.md`.*






In backend/.env: set ARMS_SUPER_ADMIN_PASSWORD (min 8 chars) and optionally ARMS_BRANCH_ADMIN_PASSWORD.
Run npm run bootstrap or npm run ensure-super-admin -- --force.
Start with npm run dev from the repo root (not frontend-only).
Sign in with login id super-admin (not the role name system_supervisor).

pm run migration:run    # applies InvoiceVoidReissue migration
npm run dev
npm run verify-billing # optional smoke check