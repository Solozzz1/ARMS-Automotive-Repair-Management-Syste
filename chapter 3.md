CHAPTER 3: ANALYSIS PHASE

3.1 Introduction
Across CROCO Motors’ service network, the workshop floor still runs on a rhythm that predates integrated enterprise software: a customer’s complaint is copied onto a **paper job card**, the card travels from desk to bay by hand, spare parts are chased by **telephone** and scribbled notes, and the story of the repair—what was done, with which parts, under which warranty rules—must later be **reconstructed from folders and memory** before invoices go out and claims go up the franchise channel. That everyday reality is the **current manual system** this chapter takes as its subject. It is not a single piece of software but a mesh of **forms, conversations, branch-local files, and informal coordination** that keeps multi-franchise after-sales service moving in Harare, Bulawayo, Mutare, and beyond.

Good systems work begins by understanding that **as-is** world on its own terms (Satzinger, Jackson and Burd, 2016; Sommerville, 2016). Chapter 1 argued why change is necessary at CROCO Motors; Chapter 2 showed that investment and organisational readiness can support a successor solution. **Here, the lens stays on the manual operation itself:** how evidence about it was collected (§3.2), how it is described end to end (§3.3), how its workflows and information moves are modelled (§3.4–§3.5), and where it systematically falls short (§3.6). Short closing sections record, for completeness of the analysis phase, **how the organisation might respond** to those findings and **what capabilities any replacement would have to exhibit** (§3.7–§3.8)—without laying out screens, architecture, or the full specification of a new product.

The **Automotive Repair Management System (ARMS)** is the proposed response to this manual baseline, but its **design, diagrams, data structures, interfaces, and security treatment are deliberately reserved for Chapter 4**, where that system is developed in full. What follows is therefore an evidence-based portrait of **CROCO Motors today**: the manual system whose limits pave the way for the proposal that comes next.

3.2 Information Gathering
Information gathering is the systematic collection of data about the **current manual operation** so that descriptions, models, and critiques of the as-is system rest on evidence rather than assumption (Saunders, Lewis and Thornhill, 2019). The methods used here align with the instruments outlined in Chapter 1 (§1.6): **semi-structured interviews**, **questionnaires**, **direct observation**, and **document analysis**, combined to support **triangulation** and reduce bias from any single source (Yin, 2018).

3.2.1 Data Collection Methods Used
Four primary methods were employed to capture how CROCO Motors’ **manual service process** actually behaves in Harare, Bulawayo, Mutare, and related branches. Semi-structured interviews were held with service managers, advisors, parts staff, and mechanics. Questionnaires were distributed to workshop and parts teams to quantify delay, rework, stock-out, and documentation frequencies. Direct observation covered customer check-in, job card routing, parts counter interaction, and billing handoffs. Document analysis examined **paper job cards**, status boards, requisition notes, invoices, warranty files, and ad hoc management summaries. Together, these methods targeted the **manual artefacts and coordination habits** that define service work at CROCO Motors today.

3.2.2 Semi-Structured Interviews
Semi-structured interviews use a topic guide while allowing follow-up probes, balancing consistency with depth (Kvale and Brinkmann, 2009; Saunders, Lewis and Thornhill, 2019). Interviewees were selected to span the full chain from intake to warranty submission so that **manual workarounds** (e.g. who phones which branch for stock) could be reconstructed accurately.

Advantages: Rich explanation of **why** steps exist and how exceptions are handled—critical for warranty and urgent repair rules (Kvale and Brinkmann, 2009). Ambiguity could be resolved immediately, reducing specification error. Participation supported change readiness (Kotter, 1996).

Disadvantages: Time-consuming scheduling and analysis (Saunders, Lewis and Thornhill, 2019). Interviewer and respondent bias required conscious control (Kvale and Brinkmann, 2009). Qualitative notes had to be systematically collated (Yin, 2018).

3.2.3 Questionnaires
Questionnaires gather standardised responses suitable for comparison across branches (Saunders, Lewis and Thornhill, 2019; Dillman, Smyth and Christian, 2014). They were used to measure how often **manual coordination** leads to delays, duplicate data entry, or stock checks by phone.

Advantages: Economical coverage of many staff across locations; comparable metrics between Harare, Bulawayo, and Mutare; anonymity encouraged frank answers about cross-branch friction (Dillman, Smyth and Christian, 2014).

Disadvantages: Limited depth unless open items were added, which then required coding (Saunders, Lewis and Thornhill, 2019). Wording sensitivity necessitated a pilot (Dillman, Smyth and Christian, 2014). Low or rushed response could bias results; interviews and observation supplied interpretive context.

3.2.4 Direct Observation
Direct observation records behaviour in context without necessarily interrupting the work (Marshall and Rossman, 2016; Saunders, Lewis and Thornhill, 2019). Sessions focused on **physical job card movement**, parts desk queues, and verbal handoffs between advisors, technicians, and accounts.

Advantages: Surfaced real queues and **workarounds** that interviews might omit (Marshall and Rossman, 2016). Gave a reliable basis for the activity diagram and DFD fragments (Satzinger, Jackson and Burd, 2016). Triangulation with interviews strengthened or challenged verbal accounts (Yin, 2018).

Disadvantages: Possible Hawthorne effect, mitigated partly by repeat visits (Marshall and Rossman, 2016). Busy floors made complete coverage of peak periods difficult. Phone-based coordination between roles was not always visible. Confidentiality required careful handling of customer-identifying detail (Saunders, Lewis and Thornhill, 2019).

3.2.5 Document Analysis
Document analysis interprets existing records for patterns, data items, and implicit rules (Bowen, 2009). **Paper job cards**, requisition slips, and warranty packs were treated as primary evidence of the **manual system’s data reality**.

Advantages: Tangible evidence of fields, signatures, and attachments expected by franchises (Bowen, 2009). Economical once access was granted. Supported validation rules for a future digital model.

Disadvantages: Missing, illegible, or outdated files (Bowen, 2009). Handwriting and abbreviations required interpretation. Restricted financial or warranty folders sometimes limited completeness.

3.2.6 Findings on Information Collection
The blended approach improved reliability: interviews and observation explained **why** the manual system behaves as it does; questionnaires indicated **how widespread** pain points were; documents anchored claims in **artefacts**. The evidence base is sufficient to model the current system, document its weaknesses, and support the concise capability outline at the end of the chapter—while leaving full specification of a replacement to Chapter 4.

3.2.7 Triangulation, Rigour, and Ethics
Findings were cross-checked across sources (Yin, 2018). Contradictions were recorded and resolved where possible through follow-up. Participation was voluntary; identifiers were minimised in notes. Limitations include uneven seasonal coverage and partial document access—typical constraints in organisational fieldwork (Saunders, Lewis and Thornhill, 2019).

3.3 Analysis of the Existing Systems
This section **describes the current system** at CROCO Motors—the **manual and fragmented service operation** that is the centrepiece of this chapter. Detailed critique is deferred to §3.6 (Weaknesses), in line with the project guide’s separation between **description** and **evaluation**.

3.3.1 Overview of the Manual-Centric Service Operation
Today, service operations rely on a **predominantly manual system**: customer, vehicle, and job information live on **paper** and in **branch-local files**; digital tools, where they exist, are not a single integrated backbone. A customer visit begins with a **handwritten job card** on a template that may differ by branch or franchise habit. The service manager is informed in person or by internal message; bays and technicians are assigned through **conversation** and local practice. During diagnosis and repair, status is conveyed by **word of mouth**, short notes, or whiteboards—not by a shared digital state. Parts staff receive requests by **phone**, counter slip, or handwritten note; if a line is busy or a colleague is off-site, the technician waits or escalates informally. **Inter-branch stock** is discovered by **ringing** other depots; transfers and supplier orders are tracked on paper or in disconnected spreadsheets. At completion, the technician signals the advisor **verbally**; billing and vehicle release depend on that handoff. **Warranty evidence** is assembled **after the fact** from scattered paper. **Management views** are built by **manually merging** branch inputs, so leadership rarely sees the workshop as it is “now.”

This is the **manual system** in the sense intended throughout this research: not merely “lack of software,” but a **coherent but fragile** way of working held together by paper, telephones, and local knowledge—consistent with the organisational context and problem definition in Chapter 1.

3.3.2 End-to-End Flow in the Current Environment
The sequence from check-in to release follows the same logical stages a formal system would use—intake, assignment, repair, parts fulfilment, billing, release—but the **medium** is manual. Authorisations and extra-work approvals may require physical presence. Franchise-specific warranty notes are copied onto forms or clipped to folders. **Fleet and corporate** clients depend on the same manual chain for consolidated evidence, which Chapter 1 identified as a growing strain.

3.3.3 Organisational, Franchise, and Infrastructure Context
CROCO Motors is multi-branch and multi-franchise (e.g. Toyota, Suzuki, Isuzu, UD Trucks). Each principal imposes documentation and parts conventions. Without a unified digital record, **each location optimises locally**, which inflates total inventory carrying cost and extends job time (Laudon and Laudon, 2021). **Connectivity and power** variability reinforce reliance on paper and deferred data entry (Heeks, 2002)—a real-world constraint noted here because it shapes how staff work today; any successor environment would need to account for it (see §3.8.2 for capability constraints often attached to such contexts).

3.3.4 Operational Resilience of Paper-Based Practices
The manual system has **operational resilience** staff know well: basic intake and repair can continue when networks fail; paper does not require electricity at the moment of writing. Familiarity with forms reduces training friction for **status quo** tasks. These characteristics explain why the manual paradigm persists; they do **not** remove the structural limits analysed in §3.6, but they explain implementation risks (e.g. change management) treated in Chapter 2.

3.3.5 Summary
The existing system is best understood as a **manual, branch-centric service operation** with **informal integration** between roles and sites. The following sections model that system more formally (process and data views) before weaknesses, alternatives, and requirements are stated explicitly.

3.4 Process Analysis
This section explains the **processes** in the current manual system and presents an activity diagram from customer arrival through vehicle release. Delays cluster where **physical job cards**, **verbal status**, and **telephone parts checks** decouple information from work—typical symptoms of fragmentation (Hammer and Champy, 2006).

3.4.1 Activity Diagram / Flowchart of the Current System
The activity diagram in Figure 3.1 shows sequential and parallel activities, decisions (e.g. parts available locally vs inter-branch), and handoffs between advisors, managers, technicians, and parts staff.

https://media/image3.png{width="6.5in" height="7.157638888888889in"}

Figure 3.1: Current System Activity Diagram / Flowchart (CROCO Motors manual service process)

The flow begins with arrival and **manual** check-in, **handwritten** job card creation, **physical** delivery to the manager, **verbal** technician assignment, diagnosis, **phone- or slip-based** parts requisition, repair, **verbal** completion notice, **manual** billing, and release. Decision points include local vs remote parts availability, approvals for additional work, and warranty-related checks—often resolved through **local practice** rather than a shared rule engine.

3.4.2 Process Observations
Job cards **queue on desks**; advisors **walk to the workshop** for updates when telephone answers are slow. Parts staff lose time to **serial phone calls** across branches. Billing waits on **manual** confirmation of completion, extending customer waiting time.

3.4.3 Bottlenecks in the Current Workflow
Six bottleneck themes were observed: (1) **intake-to-assignment** delay when paper is not immediately actioned; (2) **priority and queue visibility** limited to verbal norms; (3) **parts verification** by call and personal contact, with duplicate orders; (4) **status propagation** from workshop to front desk relying on interruption; (5) **billing trigger** tied to verbal handoffs; (6) **late assembly** of warranty packs from dispersed paper, raising omission risk.

3.4.4 Conclusion on Process Analysis
The manual process “works” day to day but scales poorly: every handoff adds delay and error risk. Digitally defined states, timestamps, and integrated parts flow—specified in Chapter 4—are the structural response to these observations.

3.5 Data Analysis
This section explains how data is **input**, **processed**, and **output** in the current manual system, and includes the **context diagram** and **level 1 DFD** required by the project guide.

3.5.1 Data Inputs, Processing, and Outputs
**Inputs:** Handwritten customer and vehicle details; complaint text on job cards; signatures; parts requests on slips; technician notes; warranty-related annotations.

**Processing:** Manual assignment; manual stock checks by phone; arithmetic for invoices (calculator/spreadsheet); **manual** collation of warranty folders from multiple paper sources.

**Outputs:** Paper job cards; typed or handwritten invoices; verbal or ad hoc customer updates; **manually** compiled management summaries; warranty submissions built from physical files.

Reliance on paper, voice, and disconnected spreadsheets weakens **consistency and traceability**: duplicate capture of customer data, lag between workshop reality and management reports, fragile audit trails, and difficult reconstruction of history for disputes.

3.5.2 Context Diagram of the Current System
Figure 3.2 depicts the **manual service system** as one central process and its external entities.

https://media/image5.png{width="6.5in" height="4.563194444444444in"}

Figure 3.2: Context Diagram of the Current System (manual CROCO Motors service operation)

Entities include **Customers**, **Service Advisors**, **Technicians**, **Parts Department**, **Management**, and **Suppliers**, interacting through **paper, telephone, and informal messages** rather than a single system interface.

3.5.3 Data Flow Diagram of the Current System (Level 1)
Figure 3.3 decomposes a representative fragment—**parts requisition and fulfilment**—showing how data moves between manual processes and local stores.

https://media/image6.png{width="4.519699256342957in" height="4.951388888888889in"}

Figure 3.3: Current System Level 1 Data Flow Diagram (Parts Requisition and Fulfilment)

Sub-processes include request capture on paper, manual validation, **phone-based** stock checks, and fulfilment via transfer or supplier order, with **branch-local** stock records and **no enterprise-wide** real-time stock view.

3.5.4 Conclusion on Data Analysis
Conceptually, the firm already “has” customers, vehicles, jobs, and parts—but **no single source of truth**. Duplication, inconsistency, and incomplete warranty trails follow directly from the manual media. That gap motivates a **properly modelled digital core** in principle; entity-level and physical database design for the proposed system is **Chapter 4’s** task.

3.5.5 Data Quality Dimensions in the Manual Context
Poor data quality often harms operations more than missing features (Wang and Strong, 1996). Under manual operation, **accuracy and completeness** suffer from handwriting and skipped fields; **timeliness** suffers because management sees **aggregated** data late; **consistency** suffers from divergent branch forms; **accessibility** suffers because history is **physical** and **branch-bound**.

3.6 Weaknesses of the Current System
The weaknesses below are the **analysis-phase** counterpart to Chapter 1’s problem definition. Each limitation is a **consequence of the manual, fragmented system** under study; the mapping to Chapter 1 themes (fragmentation, turnaround, inventory, warranty, analytics, fleet) is intentional.

3.6.1 Data Fragmentation and Lack of Cross-Branch Integration
Records are **paper- and branch-local**. A customer serviced in Harare who visits Bulawayo cannot be served with full history without **phone calls and file chasing**—repeating Chapter 1’s silo narrative (Davenport, 2018). Duplicate capture and inconsistent master data follow.

3.6.2 Poor Process Visibility and No Real-Time Tracking
Managers lack a live view of bays and jobs; status is **verbal or handwritten**. Advisors cannot promise accurate completion times; bottlenecks are noticed **late**.

3.6.3 Inventory Blindness and Slow Inter-Branch Fulfilment
Stock visibility is **local**. Staff spend substantial time **calling** other branches (aligning with Chapter 2’s operational pain points). Emergency supplier orders coexist with **idle stock elsewhere**; vehicle downtime extends (Chopra and Meindl, 2019).

3.6.4 Manual Warranty Documentation and Claim Risk
Warranty packs are **assembled retrospectively** from fragmented paper. Missing or weak evidence invites **rejections** and delayed reimbursement—echoing Chapter 1’s revenue and compliance concerns.

3.6.5 Delayed and Manual Management Reporting
KPIs depend on **manual consolidation**; reports are **weekly or monthly** and stale. Leadership lacks timely insight on recurring faults, turnaround, or parts intensity.

3.6.6 Informal Coordination That Does Not Scale
Tribal knowledge, personal contacts, and shift-dependent habits replace **standard workflows**. Quality and speed **vary** by branch and by who is on duty; turnover **erodes** capability.

3.6.7 Table of Weaknesses and Implied Capability
Table 3.1 links each weakness of the **manual** operation to the kind of capability a replacement would need—foreshadowing objectives in Chapter 1 (§1.5) and value themes in Chapter 2, while **full solution design** remains for Chapter 4.

Table 3.1: Weaknesses of the Current Manual System and Implied Capability for a Successor

Weakness	Current Operational Impact	What a successor system must be able to do (detailed in Ch. 4)
Disjointed customer and vehicle history on paper	Repeated capture; poor continuity across branches; weak fleet governance	Centralised master data with authorised cross-branch access; single customer/vehicle view
No end-to-end job visibility; verbal updates only	Queue chaos; advisors pulled onto the floor; customer frustration	Digital job cards with defined states, timestamps, and role-based visibility
Manual parts coordination by phone	Longer cycles; emergency orders; high staff time on stock checks	Unified inventory view; digital requests, transfers, and adjustments
Retrospective manual warranty documentation	Rejections and rework; slow cash recovery; audit stress	Structured capture and **generated** warranty support packs at job completion
Sluggish manual management reporting	Decisions on old data; reactive management	Online KPIs and scheduled reports from transactional data
Informal coordination	Variability; knowledge loss under pressure	Standard workflows, notifications, RBAC, and audit trails

3.7 Evaluate Alternatives (Refer to Feasibility Analysis)
Alternatives are judged against **technical, economic, social, and operational** feasibility and stakeholder value, as established in **Chapter 2, §2.3** (Satzinger, Jackson and Burd, 2016; Laudon and Laudon, 2021). Table 3.2 lists comparison criteria.

Table 3.2: Alternative Comparison Criteria

Criterion	Meaning in This Project
Contextual fit	Support for multi-branch, multi-franchise rules, transfers, and warranty evidence
Integration level	One logical model for customers, vehicles, jobs, parts, billing, reporting
Controllability	Ability to evolve local rules without vendor lock-in
Cost profile	One-time vs recurring cost; total cost of ownership
Risk exposure	Migration, adoption, continuity
Time to value	When measurable relief from manual fragmentation appears

3.7.1 Outsource (Outline Reasons Why Not)
Buying or outsourcing a generic product could shorten initial delivery but is **not** preferred. Off-the-shelf packages rarely match **CROCO’s** combined franchise, branch-transfer, and documentation logic without heavy customisation; integration fees and licence cycles recur (Satzinger, Jackson and Burd, 2016). Control over workflows and audit trails would be **shared** with vendors. Hence outsource is rejected as primary strategy.

3.7.2 Improvement (Outline Reasons Why Not)
“Improvement only”—tighter paper SOPs plus shared spreadsheets—would leave **structural fragmentation** intact (Hammer and Champy, 2006). Inter-branch visibility and a **single** service history would remain unreliable. Operating cost of **manual coordination** and warranty risk would stay high (Laudon and Laudon, 2021). Improvement alone is insufficient.

3.7.3 Development (Why, Justify in Terms of Costs from Others)
**Custom development of ARMS** is recommended. A unified digital core becomes the **single source of truth** for branches, parts, warranty, and reporting (IEEE, 2018; Pohl and Rupp, 2011). Chapter 2’s economic case (positive net benefit, ROI **82.3%**, payback **≈1.21 years**) compares favourably to perpetual licensing or continued **manual** losses (Ward and Daniel, 2012). Technical and social feasibility were already accepted subject to change management (**Chapter 2**). Development best addresses the **differentiators** that matter to CROCO: cross-branch stock truth, digital job state, and warranty pack discipline.

Table 3.3: Alternative Evaluation Summary

Criterion	Outsource	Improvement	Development
Contextual fit	Partial; customisation needed	Poor; fragmentation remains	Strong; tailored to CROCO
Integration level	Limited by product	Weak	Full across modules
Controllability	Vendor roadmap	High but tool-limited	Full with governance
Cost profile	Recurring licences	Low capex, high opex inefficiency	Balanced with strong net benefit (Ch. 2)
Risk exposure	Lock-in, integration	Ongoing operational risk	Phased mitigation (Ch. 2 risk register)
Time to value	Fast only for generic scope	Immediate but shallow	Medium; staged rollout

3.8 Requirements Analysis (These Should Aim to Address the Weaknesses Identified in 3.6 Above)
Requirements are traceable to §3.6 and to Chapter 1 objectives. **§3.8.1** states functional requirements and includes the **use case diagram** mandated by the project guide. **§3.8.2** states non-functional constraints.

3.8.1 Functional Requirements (Use Case diagram)
The use case model summarises **what actors require** from ARMS at the boundary of the proposed system. Figure 3.4 provides the required **use case diagram**; it generalises the detailed functional requirements that follow. Primary actors align with Chapter 2 stakeholder groups: **Service Advisor**, **Service Manager**, **Technician**, **Parts Staff**, **Finance/Accounts**, **Executive Management**, **Customer / Fleet** (initiating or receiving outputs), and external **Supplier** interactions as supported by procurement workflows. The system under design is **ARMS**.

https://media/image7.png{width="6.5in" height="5in"}

Figure 3.4: Use Case Diagram for the Proposed ARMS (boundary and main use cases)

Representative use cases include: **Register/update customer and vehicle**; **View cross-branch service history**; **Create and track digital job card**; **Assign technician/bay**; **Request/issue parts**; **Initiate inter-branch transfer**; **Generate invoice and warranty pack**; **View dashboards and reports**; **Administer users and roles** (including audit). These use cases operationalise the weaknesses-to-response mapping in Table 3.1 and the Chapter 1 objectives.

The following functional requirements specify mandatory system behaviour, grouped by the weakness categories in §3.6.

**Requirements addressing data fragmentation (§3.6.1):**

Centralised Customer and Vehicle Registration: The system shall enable registration of customers and vehicles with unique identifiers consistent across branches, allowing authorised users at any site to retrieve complete records without phone-based file retrieval.

Cross-Branch Service History Access: The system shall provide immediate retrieval of full service history by vehicle identifier regardless of prior servicing branch, without manual inter-branch coordination.

**Requirements addressing poor process visibility (§3.6.2):**

Digital Job Card Creation and Tracking: The system shall support digital job cards with defined states (e.g. Pending, Assigned, In Progress, Awaiting Parts, Complete, Invoiced, Closed) and timestamps on transitions, superseding paper job cards for standard operations.

Real-Time Workshop Dashboard: The system shall present service managers with a live view of bay occupancy, assignments, job status, and queue indicators updated from transactional events.

**Requirements addressing inventory blindness (§3.6.3):**

Centralised Parts Inventory: The system shall maintain a consolidated view of stock across branches with updates as issues and receipts occur, removing routine **telephone** stock discovery.

Inter-Branch Transfer Workflow: The system shall support transfer requests, approvals, shipping/receipt, and automatic stock adjustments at both ends.

**Requirements addressing warranty documentation (§3.6.4):**

Automated Warranty Documentation: The system shall capture structured warranty-relevant data (service, parts, labour, technicians, signatures as required) and assemble compliant submission packages at job completion.

**Requirements addressing delayed reporting (§3.6.5):**

Automated Management Dashboards and Reports: The system shall provide KPI dashboards and schedulable reports (e.g. turnaround, bay utilisation, parts usage) from live data without manual consolidation.

**Requirements addressing informal coordination (§3.6.6):**

Role-Based Access and Audit Trails: The system shall enforce authentication, authorisation, and auditable logs for security- and warranty-sensitive actions.

Standardised Digital Workflows: The system shall enforce configurable standard flows and notifications for jobs, parts, and warranty steps, reducing dependence on ad hoc verbal coordination.

Together, these functional requirements translate the **manual system’s gaps** into testable obligations for the design in Chapter 4.

3.8.2 Non-Functional Requirements (Outline Constraints)
Non-functional requirements constrain quality attributes (ISO/IEC, 2011; IEEE, 2018).

**Performance:** Typical transactions within **three seconds** under normal load; dashboard refresh cadence suitable for near-real-time workshop oversight (e.g. **≤30 seconds**); standard reports within **ten seconds**; customer/vehicle search within **two seconds**.

**Availability and reliability:** Target **99.5%** availability in published hours excluding planned maintenance; unscheduled downtime bounded in line with business continuity planning; daily backups retained **30 days**; restore tests **quarterly**.

**Security and privacy:** Role-based access with distinct roles (e.g. Advisor, Manager, Technician, Executive); password policy; **MFA** for privileged roles; comprehensive security logging retained **≥365 days**.

**Usability:** Role-specific UI; shallow navigation; clear validation messages; technician interfaces suitable for **tablet** use in workshop conditions.

**Scalability:** Additional branches without architectural redesign; **≥50** concurrent users organisation-wide; growth headroom for customer and vehicle volumes over a **five-year** horizon.

**Maintainability:** Modular components; versioned schema migrations; architecture and API documentation.

**Interoperability:** Export to **CSV/PDF**; documented APIs for future links to finance, manufacturers, or payments.

**Offline / degraded connectivity:** Queue critical technician updates for synchronisation when connectivity returns, reflecting Zimbabwean branch realities noted in §3.3.3.

3.9 Conclusion
This chapter has stayed with **CROCO Motors’ current manual service system**: how it was studied (§3.2), how it operates in practice (§3.3), how its processes and data behave when modelled (§3.4–§3.5), and why that mode of working hits structural limits (§3.6). The short sections on strategic response and implied capability (§3.7–§3.8) close the analysis phase in line with the project documentation structure; they **do not** exhaust a new system—that work belongs to **Chapter 4**, where the **Automotive Repair Management System (ARMS)** is specified in detail: context and data-flow design for the **proposed** system, architecture, database, programs, interfaces, security, and related design artefacts.

Taken together, the analysis establishes an evidence-based **baseline** from manual fragmentation to informed expectation: what a successor must fix, and why Chapter 4’s design effort is warranted.
