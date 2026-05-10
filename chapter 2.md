CHAPTER 2: PLANNING PHASE
2.1 Introduction
The chapter gives the planning stage of the Automotive Repair Management System (ARMS) that is proposed to take place at CROCO Motors. Following the best practice of systems development, planning clears up business worth, test feasibility, risk exposure, stakeholder mapping, and the implementation plan prior to coding commencement (Project Management Institute, 2021; Sommerville, 2016). This chapter thus establishes an arguable foundation to proceed to the analysis and design, staying abreast of the importance of efficiency of the service offered by the enterprise, integration across branches, and quantifiable organizational results.

2.2 Business Value
There are several interest groups that the ARMS initiative is creating value. Value is anticipated in line with the digital transformation literature, such that the process integration, visibility of data, and quality of services can be provided concurrently (Westernman, Bonnet and McAfee, 2014). Moreover, the value of information systems is enhanced when service quality, information quality, and system quality are all enhanced (DeLone and McLean, 2003).

2.2.1 Shareholder Value
The shareholder value should be the enhanced service profitability and the increased use of the available workshop assets. Digital job management decreases the idle bay and allows more work to be billed on a single day and not necessarily investing in more physical infrastructure. Improved warranty documentations also insure revenue recovery to franchise principals through reduction in the risk of claim denial.

2.2.2 Customer Value
The customers will benefit through shortened waiting time, improved visibility of progress, and the ability to have a uniform history of service across branches. The continuity of vehicles records and enhancement of trust during the diagnosis and quotation is achieved through unified records. Consolidated service history reports and billing improve overhead reduction in administration as well as governance of contracts in the case of fleet clients.

2.2.3 Employee Knowledge Value
The system transforms fragmented tacit knowledge into organizational knowledge that can be reused through capturing diagnostics, repairs and parts utilization into a structure format. This helps in accelerating the onboarding process, improving the consistency of the troubleshooting process, and making informed decisions by the supervisors (Davenport and Prusak, 1998).

2.2.4 Channel Partner Value
Partners (with franchises like Toyota, Isuzu, Suzuki, UD Trucks etc) enjoy cleaner trails of warranty evidence and superior compliance records. Standardized documents enhance the quality of communication between dealership and manufacturer technical departments, and a decrease in the number of dispute cycles in the course of claims.

2.2.5 Supplier Value
There is an improvement in demand visibility that benefits the suppliers. This information is beneficial because it helps to plan reorders, minimizes emergency orders, and has more consistent purchasing cycles based on the cross-branch consumption data. This has the ability to enhance the service levels of suppliers and minimize lead-time uncertainty in the critical parts groups.

2.2.6 Managerial Value
Managers receive close to real-time signals of job backlog, bay occupancy, and mechanic allocation, and parts bottlenecks. That enhances tactical control and strategic planning by making evidence-based decisions instead of relying on manuals to make estimates (Laudon and Laudon, 2021).

2.2.7 Societal Value
Better quality of maintenance will have an indirect effect on road safety and environmental performance through minimizing vehicles which are likely to breakdown and unnecessary repeat repairs. The development of local digital capabilities by the project is also achieved by the ICT-enabled process modernization of Zimbabwean industry.


2.2.8 Business Value Decision and Synthesis.
Advantages:
Value is shared on a basis of financial, operational, customer, and knowledge bases as opposed to being centralized. Cross-branch data visibility generates repetitive benefits which gain momentum over time as the quality of data is enhanced. The profile of the expected values coincides with the current constructs of IS success of system quality, information quality, service quality (DeLone and McLean, 2003).

Disadvantages:
Realization of value requires long term data quality and adherence by the user to the process standards. Not all the societal and reputational benefits are direct and more difficult to measure. Depending on the maturity of a branch and the discipline of the management, benefits might differ.

Business value:
ARMS initiative is a business value-based initiative. It is decided in favor of the decision since the expected enterprise-wide benefits are material, varied in nature and strategically aligned with priorities of service transformation at CROCO Motors.

2.3 Feasibility Analysis
In information systems project appraisal, feasibility is evaluated on the technical, economic, social, and operational levels as it is suggested (Satzinger, Jackson and Burd, 2016).

2.3.1 Technical Feasibility
Technical feasibility is a way of assessing the ability of the project to be constructed and maintained using people, software and infrastructure that are available.

Current state:
Basic computers and internet connectivity is already available in branches though the reliability varies depending on location. The current records are partially paper-based and partially dispersed in individual files/systems.

Required state:
Web based application stack having secure role-based access and audit logs. Centralized relational data (PostgreSQL) of customer, vehicle, job card, inventory and billing. High volume centers with standardized branch connection with backup internet.

Regarding enterprise architecture, such a direction is aligned with the principles of technology readiness and compatibility to capabilities applied in IS planning and implementation governance (TOGAF Standard, 2018).

Human resource requirements:
1.	Project manager
2.	Systems analyst/business analyst
3.	Backend developers
4.	1 Frontend developer
5.	1 Database administrator
6.	1 QA/test engineer
7.	1 Trainer/change support officer

Advantages:
The well-established and mature practices in web engineering minimize uncertainty in the implementation.  
In my case, PostgreSQL has a good transactional integrity, robust security policies, and scalable feature which have been of great help in processing enterprise service records.  
I am a fan of the modular web architecture since it allows us to introduce features one after another and allows us to more easily integrate with external systems in the future.

Disadvantages:
	Depending on the connection of a branch may cause tangle in real time sync in areas with low network strength.  
	It could be more costly in the short run to hire talented devs.  
	Moving the data in pieces and parts records contributes towards the technical burden itself.

In conclusion on technical feasibility:  
The technical feasibility of the project appears to be not a significant issue because the technology stack is not new, the expertise exists, but we simply need to upgrade the infrastructure in small steps (Sommerville, 2016; PostgreSQL Global Development Group, 2026). The largest step would be to proceed with a web-based implementation with PostgreSQL and a gradual process of securing the infrastructure since the advantages are definitely more than the technical disadvantages identified.

2.3.2 Economic Feasibility  
I will benchmark the expenditures with the quantifiable benefits at local market conditions. I maintain the estimates on the lower end to ensure that I am not overstating the returns. This would support the best practice in benefits management that aim to measure the value post-implementation and not the approval once only (Ward and Daniel, 2012).

Economic assumptions:
	Everything is in USD to ensure that the budget remains constant.  
	The computation of benefits is made with a constant adoption curve during the initial year of operation.  
	I am assuming no significant regulatory or tax shock within the initial 18 months.  
	Branch coverage schemes and workload remain relatively constant with existing operations.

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



Table 2.3: Estimated annual tangible benefit (USD).  
Description	Amount (USD)
Total Tangible Benefit	69,300
Total Annual Operating Cost	22,200
Net Annual Benefit	47,100

Net annual benefit = 69,300 − 22,200 = 47,100  

Return on Investment (ROI) Analysis
Metric	Formula	Calculation	Result
Return on Investment	ROI = (Net Annual Benefit / One-time Cost) × 100	(47,100 / 57,200) × 100	82.3%

Payback Period Analysis
Metric	Formula	Calculation	Result
Payback Period	Payback = One-time Cost / Net Annual Benefit	57,200 / 47,100	≈ 1.21 years

Sensitivity Analysis (Decision Support)
Sensitivity analysis involves re-examining the business strategy to assess its robustness and profitability under changing conditions.
Scenario	Net Annual Benefit (USD)	Payback Period (Years)
Baseline Scenario	47,100	1.21
15% Decrease in Annual Benefits	36,705	1.56
10% Increase in Annual Operating Costs	44,880	1.27

Interpretation
The analysis shows that:
	The project yields a high ROI of 82.3%, indicating strong financial viability.
	The payback period of approximately 1.21 years suggests a relatively quick recovery of the initial investment.
	Even under adverse conditions (reduced benefits or increased costs), the project remains economically viable, with acceptable payback periods.
Overall, the project demonstrates financial resilience and sustainability, making it a sound investment decision.

Advantages:
	Net benefit in the first year of operation is positive and indicates that the system is sustainable post go-live.  
	A payback of an ICT enabled transformation should take not more than 1.2 years.  
	The gains include revenue protection (e.g. warranty) and productivity gains (turnaround and admin).

Disadvantages: 
	The achievement of those advantages will be based on the user adoption and adherence to processes.  
	Cost assumptions may change due to inflation, foreign-exchange fluctuations and supplier-price volatility.  
	There are also volume sensitive benefits, which may change seasonally or by branch performance.

In conclusion on economic feasibility:  
The ARMS project has excellent financial viability to be rolled out in phases, with a payback period of almost 1.2 years and ROI of 82.3%. The investment in question is expected to be accepted with the conditional budget and review benefits on a periodic basis.

2.3.3 Social Feasibility  
Social feasibility examines the acceptance of the system by users and its suitability with the company culture.

Technology-adoption theory supports the social angle. UTAUT reveals that it is the performance expectancy, the effort expectancy, the social influence and the facilitating conditions that determine the way users accept organizational systems (Venkatesh et al., 2003).

Key enablers: 
	It is apparent that the user pain points are already known (paper loss, delayed updates, weak cross-branch visibility).  
	There are low friction as digital tools that are already in use by staff in service ops.  
	Resistance can be facilitated by a role-based training plan, and appointing champions in the branch.

Likely social concerns:
	Paranoia of more employee surveillance.  
	Fear in low digital-literate users.  

Controls:  
Rigorous involvement of personnel in workflow design.  
Hands‑on training by role.  
Onboarding and non-punitive post go-live support.  



Advantages:  
The solution will directly deal with what can be seen on a daily basis as frustrations, which will lead to higher perceived usefulness among the staff.  
The same view enhances the interaction between the advisors, mechanics and parts personnel.  
Digital capability is augmented through structured training that occurs at the level of the branch.  

Disadvantages:  
Increased transparency might also be viewed by some users as more surveillance.  
Disproportional digital literacy can delay the implementation in chosen teams.  
There will probably be temporary productivity losses in the course of transition.  

In conclusion on social feasibility:  
Social feasibility of the system requires implementation to be accompanied by the practical training, communication and change management that is inclusive of the user (Kotter, 1996). Thus, this project can be considered socially feasible, and it has been decided to implement a people-centered change strategy and level-based support champions in the branches.  

2.3.4 Operational Feasibility  
Operation feasibility The question that operation feasibility is asking is whether ARMS can fit a day-to-day workshop and service desk operations.  

In terms of operations, fit is strengthened through the research findings of IS success that demonstrated system and information quality as a source of user satisfaction and net benefits when integrated into the work processes (DeLone and McLean, 2003).  

Expected operational fit:  
Digital job cards are a reflection of existing paper workflow and enhance traceability.  
Branch level performance is preserved but has common visibility.  
The management reporting is automated as opposed to being consolidated by hand.  


Operational prerequisites:  
	Job lifecycle state Standard operating procedures.  
	Specified service-level requirements of parts requests and approvals.  
	Help desk process escalation matrix.  

Advantages:  
Process flow is also a familiar concept with extra traceability and control.  
The continuity increases as centralized records assist in case customers transfer between branches.  
Automated reporting also saves on the manual compilation, which is heavy on the supervisors.  

Disadvantages:  
Preliminary realignment is needed in order to standardize branch processes.  
The reliance on the timely status reporting may reveal the gaps in process discipline.  
The capacity of the support desk should be adequate in the course of early stabilization.  

In conclusion on operational feasibility:  
ARMS is practically realizable due to the fact that it does not eliminate, but supplements fundamental workshop logic, and the necessary changes to processes can be addressed by means of policy and training. It is decided that the implementation of ARMS in operations will take place in stages with regular operating instructions and the control of adherence.  

2.3.5 In conclusion on feasibility overview.  
The ARMS solution that is proposed can be done on the basis of all four dimensions. The technical and operational requirements are realistic, social adoption risks are moderate and the financial payoffs can be acceptable when project is entering the final year and the deployment pathway can be really case.  

Final feasibility decision:  
On the reviewed evidence, the ARMS project is feasible in terms of technical, economic, social, and operational aspects. The decision is to go to the next stage of the projects with controlled implementation, formal risk monitoring, and regular feasibility re-checking at significant milestones.

2.3.6 Feasibility Summary Matrix
Feasibility Type	Evidence	Decision
Technical Feasibility	Mature architecture, obtainable skills, incremental infrastructure upgrades	Feasible
Economic Feasibility	Positive net annual benefit, 82.3% ROI, ~1.2-year payback	Feasible
Social Feasibility	Clear user pain-point alignment, training controls, adoption model	Feasible (with change management)
Operational Feasibility	High process fit, manageable SOP changes, phased rollout capacity	Feasible
Overall Feasibility	All dimensions acceptable with defined controls	Proceed to Analysis Phase

2.4 Risk Analysis
Project risks are analyzed using likelihood-impact assessment in line with ISO 31000 risk principles (ISO, 2018).

Table 2.5: Risk register (summary)
Risk ID	Risk Description	Likelihood	Impact	Mitigation Strategy
R1	Data Migration Quality Risk	High	High	Staged migration, validation scripts, reconciliation sign-off
R2	Change Resistance by Users	Medium	High	Super-user model, user training, phased rollout
R3	Connectivity Outages at Branches	Medium	Medium	Dual connectivity for priority branches, implementation of retry queues
R4	Security and Privacy Breach	Low	High	Role-based access control, MFA for privileged users, audit logging
R5	Scope Creep	Medium	Medium	Establishment of change-control board and baseline scope lock
R6	Vendor/Supply Delays for Hardware	Medium	Medium	Early procurement planning and identification of approved alternative suppliers

Advantages of the selected risk approach:
	Provides a transparent basis for prioritizing controls and accountability.
	Supports proactive mitigation rather than reactive issue handling.
	Aligns with recognized enterprise risk governance practice (ISO, 2018).

Disadvantages/limitations:
	Risk scores depend on assumptions that may change during implementation.
	Some external risks (economy, supply) cannot be eliminated, only mitigated.
	Risk treatment can increase short-term cost and planning overhead.

Risk decision statement:
Given the mitigation controls defined, residual risk is acceptable for progression to the next phase, provided the risk register is reviewed at least fortnightly.

2.5 Stakeholder Analysis
Stakeholder mapping is used to priorities communication and governance (Bryson, 2004).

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
	Clarifies influence, interests, and communication needs early.
	Reduces requirement ambiguity and late-stage conflict.
	Improves implementation legitimacy through structured participation.

Disadvantages/limitations:
	Stakeholder priorities may conflict, requiring trade-off decisions.
	Broader engagement can increase decision cycle time.
	Engagement fatigue may occur if communication is excessive.

Stakeholder decision statement:
The project will use a power-interest driven engagement model, with executive and service management managed closely and operational users continuously informed and supported.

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
	Core team size: 7-8 members during peak development.
	Governance: fortnightly steering review and weekly project stand-up.
	Quality gate: no phase exit without signed deliverables and risk review.

Milestone acceptance criteria:
Milestone	Timeline	Key Deliverables
M1	End of Week 3	Approved scope baseline, stakeholder register, and risk register
M2	End of Week 10	Signed-off system architecture, data model, and security design
M3	End of Week 19	Completed test evidence for functional, integration, and security validation
M4	End of Week 22	Successful system go-live with support incidents within agreed thresholds
M5	End of Week 26	Stabilization report, lessons learned documentation, and project handover approval

Advantages of the proposed work plan:
	Clear phase boundaries improve accountability and progress tracking.
	Controlled overlap shortens delivery time without removing quality gates.
	Testing and stabilization stages reduce go-live disruption risk.

Disadvantages:
	Schedule pressure can increase if earlier phases overrun.
	Dependencies on specialist roles may create bottlenecks.
	Parallel activities require disciplined coordination and documentation.

Work plan decision statement:
The 26-week phased plan is adopted as the baseline because it balances delivery speed, governance, and quality assurance requirements for this project.

2.7 Conclusion
This chapter essentially outlines a sound plan, supported by research, of ARMS. Similarly, I have demonstrated that the project is viable to all the stakeholders and is completely feasible on technological, cost, social and operational fronts. The danger is not very great provided that I get the proper checks. The stakeholder map and work plan provide us with the realistic plan between planning and execution. Then we are fine to move on to Chapter 3 (Analysis Phase) with definite scope and success measures.
 
