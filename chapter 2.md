CHAPTER 2: PLANNING PHASE
2.1 Introduction
The chapter presents the planning stage of the Automotive Repair Management System (ARMS) proposed for CROCO Motors. Following established systems development practice, planning clarifies business value, tests feasibility, exposes risk, maps stakeholders, and defines the implementation plan prior to coding commencement (Project Management Institute, 2021; Sommerville, 2016). The chapter establishes a defensible basis for analysis and design, with emphasis on service efficiency, integration across branches, and measurable organisational outcomes.

2.2 Business Value
Several stakeholder groups stand to benefit from the ARMS initiative. Expected value is consistent with the digital transformation literature, whereby process integration, data visibility, and service quality can be advanced together (Westerman, Bonnet and McAfee, 2014). Information systems value is enhanced when service quality, information quality, and system quality improve in parallel (DeLone and McLean, 2003).

2.2.1 Shareholder Value
Shareholder value is expressed through improved service profitability and fuller utilisation of workshop assets. Digital job management reduces idle bay time and allows more billable work per day without necessarily expanding physical infrastructure. Improved warranty documentation supports revenue recovery from franchise principals by reducing the risk of claim denial.

2.2.2 Customer Value
Customers benefit from shorter waiting times, clearer progress visibility, and a consistent service history across branches. Unified records support vehicle record continuity and strengthen trust during diagnosis and quotation. Consolidated service history and billing reduce administrative overhead and support contract governance for fleet clients.

2.2.3 Employee Knowledge Value
The system converts fragmented tacit knowledge into reusable organisational knowledge by capturing diagnostics, repairs, and parts utilisation in structured form. This supports faster onboarding, more consistent troubleshooting, and better-informed supervisory decisions (Davenport and Prusak, 1998).

2.2.4 Channel Partner Value
Franchise partners (including Toyota, Isuzu, Suzuki, and UD Trucks) gain clearer warranty evidence trails and stronger compliance records. Standardised documents improve communication between dealership and manufacturer technical departments and can shorten dispute cycles during claims.

2.2.5 Supplier Value
Demand visibility for suppliers improves. That visibility supports reorder planning, reduces emergency orders, and stabilises purchasing cycles using cross-branch consumption data. Service levels can improve and lead-time uncertainty in critical part categories may fall.

2.2.6 Managerial Value
Managers obtain near-real-time signals on job backlog, bay occupancy, mechanic allocation, and parts bottlenecks. Tactical control and strategic planning benefit from evidence-based decisions rather than manual estimates (Laudon and Laudon, 2021).

2.2.7 Societal Value
Higher maintenance quality can indirectly support road safety and environmental performance by reducing breakdown-prone vehicles and unnecessary repeat repairs. ICT-enabled process modernisation also contributes to digital capability in the Zimbabwean industrial context.


2.2.8 Business Value Decision and Synthesis.
Advantages:
Value is distributed across financial, operational, customer, and knowledge dimensions rather than concentrated in a single area. Cross-branch data visibility yields cumulative benefits as data quality improves. The expected value profile aligns with information systems success constructs: system quality, information quality, and service quality (DeLone and McLean, 2003).

Disadvantages:
Realisation of value depends on sustained data quality and users' adherence to process standards. Not all societal and reputational benefits are direct or easy to measure. Benefits may vary by branch maturity and management discipline.

Business value:
The ARMS initiative is justified on business value grounds. The expected enterprise-wide benefits are material, diverse, and aligned with service transformation priorities at CROCO Motors.

2.3 Feasibility Analysis
Information systems projects are typically appraised for technical, economic, social, and operational feasibility (Satzinger, Jackson and Burd, 2016).

2.3.1 Technical Feasibility
Technical feasibility assesses whether the project can be built and maintained with available people, software, and infrastructure.

Current state:
Basic computers and internet connectivity exist in branches, although reliability varies by location. Records are partly paper-based and partly dispersed across local files or systems.

Required state:
A web-based application stack with secure role-based access and audit logs. Centralised relational data (PostgreSQL) for customers, vehicles, job cards, inventory, and billing. Higher-volume sites with standardised branch connectivity and backup internet.

Regarding enterprise architecture, this direction aligns with technology readiness and compatibility principles used in IS planning and implementation governance (TOGAF Standard, 2018).

Human resource requirements:
1.	Project manager
2.	Systems analyst/business analyst
3.	Backend developers
4.	Frontend developer
5.	Database administrator
6.	QA/test engineer
7.	Trainer/change support officer

Advantages:
Mature web engineering practices limit implementation uncertainty. PostgreSQL offers transactional integrity, robust security features, and scalability suited to enterprise service records. A modular web architecture supports phased feature delivery and future integration with external systems.

Disadvantages:
- Real-time synchronisation may be constrained at branches with weak connectivity.
- Recruiting skilled developers may increase short-term cost.
- Partial migration of legacy data and parts records adds technical effort.

In conclusion on technical feasibility:  
Technical feasibility is sound: the technology stack is proven, skills are obtainable, and infrastructure can be upgraded incrementally (Sommerville, 2016; PostgreSQL Global Development Group, 2026). The recommended path is web-based implementation with PostgreSQL and staged security hardening; expected benefits outweigh the technical drawbacks identified.

2.3.2 Economic Feasibility  
Expenditure is benchmarked against quantifiable benefits under local market assumptions. Estimates are conservative to avoid overstating returns, consistent with benefits management practice that emphasises post-implementation measurement rather than one-off approval optimism (Ward and Daniel, 2012). The figures in Tables 2.1–2.3 are illustrative projections for appraisal purposes; actual outcomes depend on adoption, utilisation, and management of the benefit realisation process.

Economic assumptions:
- Amounts are stated in USD for budget stability.
- Benefit calculations assume a steady adoption curve in the first operational year.
- No major regulatory or tax shock is assumed within the first 18 months.
- Branch footprint and workload remain broadly in line with current operations.

Table 2.1: Estimated implementation costs (USD) in one time.  
Category	Cost (USD)
Application Development and Testing	32,000
Infrastructure & Security Hardening	8,500
User Training and Change Management	6,000
Data Cleaning and Migration	5,500
Project Contingency (10%)	5,200
Total Estimated Cost	57,200
Table 2.2: Estimated Costs in Recurring Year (USD)
Category	Cost (USD)
Hosting and Backups	6,000
Support and Maintenance	10,800
Connectivity Uplift and Monitoring	3,600
Continuous Training and Refresher Courses	1,800
Total Annual Operating Cost	22,200



Table 2.3: Estimated annual tangible benefit build-up (USD).  
Benefit component	Description (illustrative)	Amount (USD)
B1	Workshop productivity and billing capture (turnaround, bay utilisation)	24,500
B2	Warranty-related revenue protection and reduced claim rejection	14,200
B3	Inventory and stock-out reduction (carrying cost, emergency orders)	12,800
B4	Administrative labour and paperwork reduction	10,600
B5	Fleet billing and reconciliation efficiency	7,200
Total tangible benefit (annual)	69,300
	Total annual operating cost (from Table 2.2)	22,200
	Net annual benefit	47,100

Net annual benefit = 69,300 − 22,200 = 47,100  

Return on Investment (ROI) Analysis
Metric	Formula	Calculation	Result
Return on Investment	ROI = (Net Annual Benefit / One-time Cost) × 100	(47,100 / 57,200) × 100	82.3%

Payback Period Analysis
Metric	Formula	Calculation	Result
Payback Period	Payback = One-time Cost / Net Annual Benefit	57,200 / 47� 1.21 years

Sensitivity Analysis (Decision Support)
Sensitivity analysis re-examines the business case under changed assumptions.
Scenario	Net Annual Benefit (USD)	Payback Period (Years)
Baseline Scenario	47,100	1.21
15% Decrease in Annual Benefits	36,705	1.56
10% Increase in Annual Operating Costs	44,880	1.27

Interpretation
The analysis indicates that:
- The project yields an ROI of approximately 82.3%, indicating strong financial viability under the stated assumptions.
- The payback period of approximately 1.21 years indicates relatively prompt recovery of the one-time investment.
- Under adverse scenarios (lower benefits or higher operating costs), the case remains economically acceptable, with payback periods within a reasonable range for ICT-enabled transformation.

Advantages:
- Positive net benefit in the first year of operation supports sustainability after go-live.
- Payback within roughly 1.2 years is favourable for this class of investment.
- Gains include revenue protection (for example warranty) and productivity improvements (turnaround and administration).

Disadvantages: 
- Achievement of these advantages depends on user adoption and process adherence.
- Cost assumptions may shift with inflation, exchange-rate movement, and supplier pricing.
- Benefits are volume-sensitive and may vary seasonally or by branch performance.

In conclusion on economic feasibility:  
Under the stated assumptions, the ARMS project shows strong financial viability for phased rollout, with payback of approximately 1.2 years and ROI of 82.3%. Approval should be conditional on budgetary discipline and periodic benefits review against actuals.

2.3.3 Social Feasibility  
Social feasibility examines user acceptance and fit with organisational culture.

Technology-adoption theory supports this angle. UTAUT identifies performance expectancy, effort expectancy, social influence, and facilitating conditions as determinants of organisational technology acceptance (Venkatesh et al., 2003).

Key enablers: 
- User pain points are already visible (document loss, delayed updates, weak cross-branch visibility).
- Friction is relatively low where digital tools are already in use in service operations.
- Resistance can be mitigated through role-based training and branch-level change champions.

Likely social concerns:
- Perception of increased employee monitoring.
- Anxiety among staff with lower digital literacy.

Controls:  
Structured involvement of personnel in workflow design.  
Hands-on training by role.  
Onboarding and non-punitive post go-live support.  



Advantages:  
The solution addresses daily operational frustrations, which should raise perceived usefulness among staff.  
A shared operational view can improve coordination among advisors, mechanics, and parts personnel.  
Structured branch-level training strengthens digital capability.  

Disadvantages:  
Increased transparency may be interpreted by some users as heightened surveillance.  
Uneven digital literacy may slow adoption in selected teams.  
Temporary productivity losses may occur during transition.  

In conclusion on social feasibility:  
Social feasibility depends on practical training, communication, and inclusive change management (Kotter, 1996). The project is considered socially feasible subject to a people-centred change strategy and branch support champions.  

2.3.4 Operational Feasibility  
Operational feasibility asks whether ARMS can fit day-to-day workshop and service-desk operations.  

IS success research links system and information quality to user satisfaction and net benefits when embedded in work processes (DeLone and McLean, 2003).  

Expected operational fit:  
Digital job cards mirror existing paper workflow while improving traceability.  
Branch-level performance is retained with enterprise-wide visibility.  
Management reporting is automated rather than compiled manually.  


Operational prerequisites:  
- Standard operating procedures for job lifecycle states.  
- Service-level expectations for parts requests and approvals.  
- Help desk escalation procedures.  

Advantages:  
Process logic remains familiar, with added traceability and control.  
Centralised records improve continuity when customers move between branches.  
Automated reporting reduces manual compilation burden on supervisors.  

Disadvantages:  
Initial realignment is needed to standardise branch processes.  
Dependence on timely status updates may expose process discipline gaps.  
Support desk capacity must be adequate during early stabilisation.  

In conclusion on operational feasibility:  
ARMS is operationally workable because it supplements rather than replaces core workshop logic; process changes can be addressed through policy and training. Staged implementation with clear operating procedures and adherence monitoring is the recommended approach.  

2.3.5 In conclusion on feasibility overview.  
On all four dimensions, the proposed ARMS solution appears achievable. Technical and operational requirements are realistic, social adoption risks are moderate and manageable, and financial payoffs are favourable under the documented assumptions, provided deployment follows a controlled pathway with milestone reviews.

Final feasibility decision:  
On the evidence reviewed, the ARMS project is feasible technically, economically, socially, and operationally. The decision is to proceed to the next project stage with controlled implementation, formal risk monitoring, and feasibility re-validation at major milestones.

2.3.6 Feasibility Summary Matrix
Feasibility Type	Evidence	Decision
Technical Feasibility	Mature architecture, obtainable skills, incremental infrastructure upgrades	Feasible
Economic Feasibility	Positive net annual benefit, 82.3% ROI, ~1.2-year payback	Feasible (assumption-dependent; see §2.3.2)
Social Feasibility	Clear alignment with user pain points, training controls, adoption model	Feasible (with change management)
Operational Feasibility	High process fit, manageable SOP changes, phased rollout capacity	Feasible
Overall Feasibility	All dimensions acceptable with defined controls	Proceed to Analysis Phase

2.4 Risk Analysis
Project risks are analysed using likelihood–impact assessment consistent with ISO 31000 (ISO, 2018).

Table 2.5: Risk register (summary)
Risk ID	Risk Description	Likelihood	Impact	Mitigation Strategy
R1	Data Migration Quality Risk	High	High	Staged migration, validation scripts, reconciliation sign-off
R2	Change Resistance by Users	Medium	High	Super-user model, user training, phased rollout
R3	Connectivity Outages at Branches	Medium	Medium	Dual connectivity for priority branches, retry queues for sync
R4	Security and Privacy Breach	Low	High	Role-based access control, MFA for privileged users, audit logging
R5	Scope Creep	Medium	Medium	Change-control board and baseline scope lock
R6	Vendor/Supply Delays for Hardware	Medium	Medium	Early procurement planning and approved alternative suppliers

Advantages of the selected risk approach:
- Transparent basis for prioritising controls and accountability.
- Emphasis on proactive mitigation rather than reactive firefighting.
- Alignment with recognised enterprise risk governance (ISO, 2018).

Disadvantages/limitations:
- Risk ratings rest on assumptions that may change during implementation.
- External risks (economy, supply chain) cannot be eliminated, only mitigated.
- Risk treatment may increase short-term cost and planning overhead.

Risk decision statement:
Subject to the mitigation controls above, residual risk is within acceptable bounds for progression to the next phase, provided the risk register is reviewed at least fortnightly and escalated when thresholds are breached.

2.5 Stakeholder Analysis
Stakeholder mapping is used to prioritise communication and governance (Bryson, 2004).

Table 2.6: Stakeholders analysis
Stakeholder Group	Key Interests / Benefits
Executive Management	Strategic visibility, financial returns, improved governance
Service Managers	Workload control, reduced turnaround time, improved resource allocation
Service Advisors	Faster check-in/check-out processes, reliable customer communication and updates
Mechanics/Technicians	Clear digital work instructions, simplified parts request processes
Parts Department	Cross-branch inventory visibility, reduction in urgent stock shortages
Finance/Accounts	Accurate billing, efficient fleet statement consolidation
Customers/Fleet Clients	Greater transparency, service consistency, reduced vehicle downtime
Manufacturers/Franchise Principals	Compliance with warranty documentation requirements

Advantages of this stakeholder strategy:
- Clarifies influence, interests, and communication needs early.
- Reduces requirement ambiguity and late-stage conflict.
- Improves implementation legitimacy through structured participation.

Disadvantages/limitations:
- Stakeholder priorities may conflict, requiring explicit trade-offs.
- Broader engagement can lengthen decision cycles.
- Excessive communication may produce engagement fatigue.

Stakeholder decision statement:
The project adopts a power–interest engagement model: executive and service management are engaged closely; operational users remain informed and supported throughout.

2.6 Work Plan
The work plan follows sequential phases with controlled overlap for efficiency and feedback.

Table 2.7: High-level timeline (26 weeks)
Phase	Duration (Weeks)	Activities
Initiation and Detailed Planning	Weeks 1 – 3	Project initiation, stakeholder alignment, detailed planning
Analysis of Existing
Processes &
Requirements	Weeks 4 – 6	Review of current systems, requirements gathering and analysis
System and Data Design	Weeks 7 – 10	System architecture design, database design, process modelling
Development and
Internal Integration	Weeks 11 – 16	Coding, module development, system integration
Testing (Unit,
Integration, System,
Security)	Weeks 17 – 19	Comprehensive testing across all system levels
Deployment, Migration & Training	Weeks 20 – 22	System deployment, data migration, user training, go-live support
Stabilization and
Closure	Weeks 23 – 26	Post-implementation support, system stabilization, project closure

Resource summary:
- Core team size: 7–8 members during peak development.
- Governance: fortnightly steering review and weekly project stand-up.
- Quality gate: no phase exit without signed deliverables and risk review.

Milestone acceptance criteria:
Milestone	Timeline	Key Deliverables
M1	End of Week 3	Approved scope baseline, stakeholder register, and risk register
M2	End of Week 10	Signed-off system architecture, data model, and security design
M3	End of Week 19	Completed test evidence for functional, integration, and security validation
M4	End of Week 22	Successful system go-live with support incidents within agreed thresholds
M5	End of Week 26	Stabilization report, lessons learned documentation, and project handover approval

Advantages of the proposed work plan:
- Clear phase boundaries improve accountability and progress tracking.
- Controlled overlap shortens delivery time without removing quality gates.
- Testing and stabilisation reduce go-live disruption risk.

Disadvantages:
- Schedule pressure increases if earlier phases overrun.
- Dependencies on specialist roles may create bottlenecks.
- Parallel activities require disciplined coordination and documentation.

Work plan decision statement:
The 26-week phased plan is adopted as the baseline schedule because it balances delivery speed, governance, and quality assurance for this project.

2.7 Conclusion
This chapter set out a research-informed plan for ARMS. Business value, feasibility (technical, economic, social, and operational), risk treatment, stakeholder engagement, and the work plan together justify proceeding toward analysis and design. Residual risks remain manageable under the defined controls and review cadence. Chapter 3 (Analysis Phase) develops requirements and as-is understanding within that scope and governance framework.
 
REFERENCES
Bryson, J.M. (2004) 'What to do when stakeholders matter: stakeholder identification and analysis techniques', Public Management Review, 6(1), pp. 21-53. Available at: https://doi.org/10.1080/14719030410001675722 (Accessed: 19 March 2026).
Davenport, T.H. and Prusak, L. (1998) Working knowledge: how organizations manage what they know. Boston, MA: Harvard Business School Press.
DeLone, W.H. and McLean, E.R. (2003) 'The DeLone and McLean model of information systems success: a ten-year update', Journal of Management Information Systems, 19(4), pp. 9-30. Available at: https://doi.org/10.1080/07421222.2003.11045748 (Accessed: 19 March 2026).
ISO (2018) ISO 31000:2018 Risk management - Guidelines. Available at: https://www.iso.org/standard/65694.html (Accessed: 19 March 2026).
Kotter, J.P. (1996) Leading change. Boston, MA: Harvard Business School Press.
Laudon, K.C. and Laudon, J.P. (2021) Management information systems: managing the digital firm. 16th edn. Harlow: Pearson.
PostgreSQL Global Development Group (2026) PostgreSQL documentation. Available at: https://www.postgresql.org/docs/ (Accessed: 19 March 2026).
Project Management Institute (2021) A guide to the project management body of knowledge (PMBOK guide). 7th edn. Newtown Square, PA: Project Management Institute.
Satzinger, J.W., Jackson, R.B. and Burd, S.D. (2016) Systems analysis and design in a changing world. 7th edn. Boston, MA: Cengage Learning.
Sommerville, I. (2016) Software engineering. 10th edn. Harlow: Pearson.
The Open Group (2018) TOGAF standard, version 9.2. Available at: https://www.opengroup.org/togaf (Accessed: 19 March 2026).
Venkatesh, V., Morris, M.G., Davis, G.B. and Davis, F.D. (2003) 'User acceptance of information technology: toward a unified view', MIS Quarterly, 27(3), pp. 425-478. Available at: https://doi.org/10.2307/30036540 (Accessed: 19 March 2026).
Ward, J. and Daniel, E. (2012) Benefits management: how to increase the business value of your IT projects. 2nd edn. Chichester: John Wiley and Sons.
Westerman, G., Bonnet, D. and McAfee, A. (2014) Leading digital: turning technology into business transformation. Boston, MA: Harvard Business Review Press.

