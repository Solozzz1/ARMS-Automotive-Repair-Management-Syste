CHAPTER 3: ANALYSIS PHASE
3.1 Introduction
This chapter examines the analysis stage of Automotive Repair Management System (ARMS) of CROCO Motors. This will aim at transforming the plans of Chapter 2 into concrete testable system requirements before we dive into design and construction (Satzinger, Jackson and Burd, 2016; Sommerville, 2016). Our project documentation format is standard: information gathering; a review of current systems; process analysis with a flowchart of the existing system flow; data analysis with a context diagram and a data flow diagram (DFD) of the current system; identification of weaknesses of the current system; alternatives evaluation, based on the feasibility study in Chapter 2; requirements analysis, using functional and a use- case diagram and a data flow diagram (DFD) of the existing system; and finally a conclusion. Our primary concern is the divided service operations in both branches and franchises that slack job processing, provide us with poor inventory visibility, inaccurate warranty records, and restrict management reporting.

Systems analysis and requirement engineering principles underlie the entire enquiry, emphasizing the importance of understanding the stakeholders, processes, and data in the real sense, before we make the commitment to design, and the importance of maintaining our specifications in a consistent and verifiable way (IEEE, 2018; Pohl and Rupp, 2011). Since we are learning about ARMS within a real company, we are applying a case-study method: we are drawing on various sources, adding background information, and stating clearly what observations can be related to these requirement statements (Yin, 2018). The final goal line having information systems success theory, which is interested in enhancing system quality, info quality, and service quality in use (DeLone and McLean, 2003).

3.2 Information gathering  
To ensure the reliability of our findings and prevent bias due to the use of a single source, we would have drawn data on a few sources (Yin, 2018). The following sub-sections indicate how we gathered the data, methods we employed, the advantages and disadvantages of these methods, as project guide suggests.


3.2.1 Data collection methods used  
We used four methods in total. We interviewed service managers, advisors, parts employees and some mechanics in some major branches in semi-structured interviews. Questionnaires were sent out to workshop and parts teams to measure repeat workflow issues. We also made actual observation of customer check in, job card, parts request and job close out. Other documents such as paper job cards, workshop status board, parts requisition notes, invoices and warranty files were also analysed.

3.2.2 Semi‑structured interviews  
A semi-structured interview involves a topic guide but allows you to explore the matter further and rearrange questions to make things congruent but flexible (Kvale and Brinkmann, 2009; Saunders, Lewis and Thornhill, 2019). Our audience was individuals who manage various sections of the service chain so that we would have a proper image of how job cards, parts, and warranty work are synchronized at CROCO Motors.

Advantages:  
	Detail and context: interviewees will be able to justify the existence of steps and exception treatment, which will be significant to the warranties and rules of urgent repair (Kvale and Brinkmann, 2009).  
	Terms that are ambiguous are clarified at the point of time, reducing subsequent mis-specs.  
	When change is handled properly, participation will assist in subsequent adoption (Kotter, 1996).  

Disadvantages:  
	It is time consuming and expensive in terms of scheduling, field work and analysis (Saunders, Lewis and Thornhill, 2019).  
	There must be neutral prompts and cross-checking of interviewer and respondent bias (Kvale and Brinkmann, 2009).  
	The qualitative analysis should remain evidenced (Yin, 2018).

3.2.3 Questionnaires  
Questionnaires are a sequence of written questions, which are used to gather standardized responses that can be summarized and compared (Saunders, Lewis and Thornhill, 2019; Dillman, Smyth and Christian, 2014). We have used them to quantify the frequency of delays, rework, stock-outs, and documentation issues throughout the branches.

Advantages:  
	Contact a large number of respondents and branches in a cost-effective manner (Dillman, Smyth and Christian, 2014).  
	Be able to give similar measures between such places as Harare, Bulawayo and Mutare.  
	Anonymity may promote truthful opinions on problems of coordination.  
	Findings are useful in clean prioritization of demands.  

Disadvantages:  
	Shallow until you include open-ended items, which in turn require coding (Saunders, Lewis and Thornhill, 2019).  
	Bad language may damage validity; a pilot exercise is necessary (Dillman, Smyth and Christian, 2014).  
	The data can be biased by low response or quick responses.  
	Interviews or observation still needed to provide qualitative explanation to elaborate associations.

3.2.4 Direct observation
In direct observation, as Marshall and Rossman (2016) and Saunders et al. (2019) put it, it is simply about observing individuals and how they engage with one another in their everyday work setting as you keep your hands off the activity. Some of the routing of job card, the bustle at the parts counter and the handoffs between the advisor, workshop, and bills departments in the area that I mostly worked with intake.

Advantages  
	Unveils the real queues and workarounds which you may not learn in interviews (Marshall and Rossman 2016).  
	Finds areas where time is consumed meaning the time they spend waiting to get parts confirmation.  
	Gives a firm foundation to the construction of correct process and data-flow models (Satzinger, Jackson and Burd 2016).  
On the one hand, triangulating this data with the interview results will help either support them or disprove what people claim (Yin 2018).

Disadvantages  
	Hawthorne effect still can manipulate behavior though more than once visit will make it softer (Marshall and Rossman 2016).  
	It is hard to schedule on a busy workshop floor and you may miss some shifts or some peak periods.  
	There are activities that remain unseen unless you shadow a number of individuals like phone-based coordination between roles.  
The privacy and confidentiality policies allow you to omit only a minimum of details and, thus, you will not always be able to document every nuance (Saunders, Lewis and Thornhill 2019).

3.2.5 Document analysis  
Document analysis is a method that contains a review of available documents in order to identify trends and evidences (Bowen 2009). In a system-building project, documentation can tend to reveal the data items and concealed business-rules - think mandatory job-card fields.




Advantages  
	Provides tangible evidence rather than being recalled subject to bias compared to requesting the staff what they tend to write down (Bowen 2009).  
	Provides subsequent data modelling, and of validation rules.  
	Economical after access.  
	Explicates the actual coverage of warranties and audits.

Disadvantages  
	There is the possibility of missing, illegible, or simply out of date files (Bowen 2009).  
	We sometimes need the translator in cases when the notes and abbreviations are written by hand.  
	Documents reflect the documentation of what was done, but not necessarily the motivation of why a rule was created.  
There are financial or warranty files that are closed-door and therefore cannot be included.

3.2.7 Findings on information collection.  
Blending mixed methods actually increases the quality and reliability of the requirements. It is a combination of interviews and observations, which explain why fragmentation and delays occur, a set of questionnaires reveals the extent of the problems being prevalent, and documents anchor the story on concrete artefacts. Concisely, the data that we have gathered is adequate to mention the current-system vulnerabilities, as well as to establish a justifiable foundation of requirements.

3.2.7 Triangulation, rigor, and ethics.  
Triangulation implied a number of independent sources to validate each other in their findings (Yin 2018). I have contrasted interview reports and the reports that I observed at the same point, read questionnaire templates with sample reports, and compared management reporting issues to the way the reports were compiled. The ambiguous questions were used and the opposing facts were retained to reduce bias (Kvale & Brinkmann 2009). The case was voluntary, I removed customer identifiers, and I also generalized sensitive numbers where the organization needed them. All this correlates with the responsible organizational research practices as described by Saunders et al. (2019). Nevertheless, all the branches’ variants, as well as seasons peaks, may not be present and some documents may be partially out of reach. The chapter 4 will then organize the walkthroughs, prototypes and pilot testing to seal these remaining gaps.

3.3 Examination of the current systems.  
At this point the service environment of CROCO Motors is half digital, half manual. There is branch-to-branch stock visibility which is poor, and it is mostly done via the phone, customer records, and vehicle records are scattered across branches, job cards mostly remain in paper form and are passed around between the supervisor, tech and advisor, parts requests are sometimes performed over the phone and usually on paper. Warranty packs are constructed on an ad-hoc basis and management reports are constructed by stitching spreadsheet and ad-hoc extractions together, which makes them slow to construct decisions.

3.3.1 The way the existing system is run.  
The advisor records complaints on opening a job card, typically a sheet of paper or a template specific to the branch, at intake. The service manager is then given or told the card to assign it a bay and tech. When diagnosing and making an amendment, communication remains informal: a terse word, a handwritten note or an in scribbling on the whiteboard. The parts staff receive their requests either over the phone, a counter slip or a quick message. When one part is not available locally, the tech makes calls to other branches to find out the whereabouts of that part and then a transfer or an order is made to a supplier. The closure will be based on the tech informing the advisor that the job is complete, after which the advisor will complete invoices and paperwork. Instead of being created automatically at the workplace, warranty evidence is collected later and pulled together using disperse fragmented paper. Therefore, the model completes transactions but places a heavy burden on person-to-person coordination, which means that performance changes depending on a branch, shift, and individual experience.

3.3.2 Organizational and environmental setting.  
Since CROCO has several branches, the absence of a common vision of operations in each location results in a situation where every location optimizes itself, increasing the total inventory and time expenditures (Laudon and Laudon 2021). The franchise dynamics introduce various warranty regulations and parts conventions that a fragmented record system is not able to handle effectively. The connectivity disparity and inconsistency in power supply altering the staff to offline mode i.e. paper and verbal confirmation means digital design must work with realistic continuity strategies, which fits the literature of IS implementation within developing and emerging-market settings (Heeks 2002). Such accounts point to the fact that certain bottlenecks do not disappear; they are not merely motivation issues.

3.3.3 Advantages and deficits of the existing system.  
Strengths: employees are used to the routines, and the system continues to operate even with poor coverage of the digital infrastructure.  

Weaknesses: There is no traceable job progression, a lot of duplication of administration, data standards are fluctuating between branches and real-time assistance of workshop and inventory decision making is weak.

3.3.4 conclusion on the existing systems.  
The as-is configuration allows CROCO to deal with simple operations but is not developed to manage data-driven, service-based, operations in a large scale. These constraints are not merely motivational, but structural, which cannot be addressed by a set of nudges alone.

3.4 Process analysis  
This section splits the process of a customer arriving to the release of a vehicle. Delays are experienced during assignment, parts delivery and billing instigations-stereotypical signs of workflow fragmentation wherein information and work are not matched in functions (Hammer & Champy 2006).



 
3.4.1 Activity diagram / flowchart of the current system
 
Figure 3.1: Current system activity /flowchart 

3.4.2 Process observations
Movement of the job cards is done manually resulting in queues between the work shop and the front desk. In the absence of digital status update, advisors are continuously running after the floor to take updates. A significant bottleneck in the case of inter-branch checks which are manual remains parts coordination. Billing does not occur until a verbal completion signal and thus this results in the close-out frequently taking a long time.

3.4.3 Bottlenecks in the workflow of the current system.
I have identified six major types of bottlenecks. To begin with, the transition between intake and assignment is delayed because the paper cards are piled up or are not visible by the managers. Second, assignment visibility is poor because verbal priorities are used in place of a singular live queue by techs. Third, the process of parts verification is based on the calls and personal contacts, and the speed varies and can repeat orders. Fourth, transferring status to the service desk makes interruptions and rework necessary whenever the workshop transfers the status to the service desk. Fifth, it is based on manual completion messages before billing is triggered and missed handoffs delay the release. Sixth, widespread dispersed files are consolidated to form warranty evidence late in the process, thus leading to the risk of omissions, and making the process more complicated.

3.4.4 Swimlane flowchart (current system)
 
Figure 3.2 presents the same process by role.

3.4.5 Conclusion on process analysis
The existing process is effective but prone to queuing and being not visible. We are moving towards a digital lifecycle of job that has audit states as well as integrated parts fulfilment.

3.5 Data analysis
This area provides the description of inputting, processing, and outputting data in the existing system. It contains a context diagram and a DFD of the existing system; the term DID in the project guide is understood as DFD, which is a common term (Satzinger, Jackson and Burd, 2016).

3.5.1 Processing, data inputs and data outputs.
All the inputs consist of customer and vehicle information, description of the complaint, job authorization, parts order, and technician findings. Processing includes assignment, diagnosis amendments, stock control, invoicing and assembling warranty files. The outputs are job cards, invoices, customer status messages, management summaries and warranty submissions. Every stage in practice relies on various media, which include paper, spreadsheet, and verbal, which makes it weak in consistency and traceability. The effects are repeated customer records, delay in information flow between the floor reality and management perspective, vulnerability to integrity loss due to the absence of signatures or discrepant coding of parts and hard work to re-create history when disputes or audits occur.

 
3.5.2 Context diagram of the current system
 

Figure 3.3 shows external entities and the current service system boundary.

3.5.4 DFD of the current system (level 1: parts requisition and fulfilment)
The following diagram illustrates the Level 1 Data Flow Diagram for the Parts Requisition and Fulfilment process. It decomposes Process 4.0 into sub-processes, beginning with the creation and validation of parts requests, followed by inventory checking, and ending with either issuing parts, inter-branch transfer, or supplier procurement. The diagram highlights the interaction with key data stores such as pending requests, stock records, and supplier orders.
 
Figure 3.4: Current system level 1 data flow diagram

3.5.5 Entity Relationship Diagram for the Proposed Automotive Repair Management System
The diagram illustrates the key entities, their attributes, and relationships within the system. It highlights how customer, vehicle, job card, parts management, and billing processes are integrated to support efficient workshop operations.
 
Figure 3.5: Entity Relationship Diagram for the Proposed Automotive Repair Management System.

Relational Database Schema (SQL)
CREATE TABLE Customer (
    Customer_ID INT PRIMARY KEY,
    Full_Name VARCHAR(100),
    Phone VARCHAR(20),
    Email VARCHAR(100),
    Address TEXT
);

CREATE TABLE Vehicle (
    Vehicle_ID INT PRIMARY KEY,
    Registration_No VARCHAR(20),
    Make VARCHAR(50),
    Model VARCHAR(50),
    Year INT,
    Customer_ID INT,
    FOREIGN KEY (Customer_ID) REFERENCES Customer(Customer_ID)
);

CREATE TABLE Branch (
    Branch_ID INT PRIMARY KEY,
    Branch_Name VARCHAR(100),
    Location VARCHAR(100)
);

CREATE TABLE Job_Card (
    JobCard_ID INT PRIMARY KEY,
    Date_Opened DATE,
    Date_Closed DATE,
    Status VARCHAR(50),
    Vehicle_ID INT,
    Branch_ID INT,
    FOREIGN KEY (Vehicle_ID) REFERENCES Vehicle(Vehicle_ID),
    FOREIGN KEY (Branch_ID) REFERENCES Branch(Branch_ID)
);

CREATE TABLE Job_Task (
    Task_ID INT PRIMARY KEY,
    Description TEXT,
    Labour_Cost DECIMAL(10,2),
    JobCard_ID INT,
    FOREIGN KEY (JobCard_ID) REFERENCES Job_Card(JobCard_ID)
);

CREATE TABLE Part (
    Part_ID INT PRIMARY KEY,
    Part_Name VARCHAR(100),
    Unit_Price DECIMAL(10,2)
);

CREATE TABLE Parts_Request (
    Request_ID INT PRIMARY KEY,
    Quantity INT,
    Status VARCHAR(50),
    JobCard_ID INT,
    Part_ID INT,
    FOREIGN KEY (JobCard_ID) REFERENCES Job_Card(JobCard_ID),
    FOREIGN KEY (Part_ID) REFERENCES Part(Part_ID)
);

CREATE TABLE Invoice (
    Invoice_ID INT PRIMARY KEY,
    Invoice_Date DATE,
    Total_Amount DECIMAL(10,2),
    JobCard_ID INT,
    FOREIGN KEY (JobCard_ID) REFERENCES Job_Card(JobCard_ID)
);

CREATE TABLE Warranty_Claim (
    Claim_ID INT PRIMARY KEY,
    Claim_Status VARCHAR(50),
    Claim_Date DATE,
    JobCard_ID INT,
    FOREIGN KEY (JobCard_ID) REFERENCES Job_Card(JobCard_ID)
);

CREATE TABLE Part_Stock (
    Stock_ID INT PRIMARY KEY,
    Quantity_Available INT,
    Branch_ID INT,
    Part_ID INT,
    FOREIGN KEY (Branch_ID) REFERENCES Branch(Branch_ID),
    FOREIGN KEY (Part_ID) REFERENCES Part(Part_ID)
);

3.5.6 In conclusion on data analysis
Our entities are already there, albeit of very poor quality, standardization and integration. It is proposed to implement one structured model and apply role-based data capture in the new system.

3.5.7 ARMS data quality dimensions.
I have seen that bad data quality is a frequent cause of operational failure than lack of functionality (Wang and Strong, 1996). Students tend to revolve around intrinsic quality such as accuracy and completeness, then contextual quality, which deals with relevance and timeliness, representational quality, or a consistent format, and accessibility quality, or the ease with which it is possible to access data. In the case of ARMS, we require correct part and labor data on warranties and billing, current workshop and parts status, identical identifiers across branches and a means of drawing cross-branch history without necessarily making ad hoc calls. The existing condition is poor in terms of uniformity, promptness, and availability due to the data coexisting in parallel systems. It implies that our requirements have to impose validation rules, master data discipline, and rules of auditability (Wang and Strong, 1996; IEEE, 2018).

3.6 Strengths of existing system.
I have subdivided the key weaknesses into six common themes, namely: data fragmentation and lack of a single cross-branch customer and vehicle history; low process visibility and poor real-time job and bay tracking; inventory blindness and slow inter-branch fulfilment decisions; no risk of warranty documentation of manual files; reporting latency of manual consolidation; and scalability due to strain on informal coordination.

3.6.1. The research-based interpretation.
Fragmentation enhances the cost of coordination, i.e., it makes learning and control impossible based on operational data (Laudon and Laudon, 2021). In the absence of a common operational picture, the managers are slow to react (Satzinger, Jackson and Burd, 2016). Inventory blindness allows stock to sit in one location as another branch idles a bay- it is an information integration issue and not a stocking policy issue. The processes of warranties are evidence-based; the presence of manual assembly increases the chances of modernization and dismissal (Bowen, 2009; IEEE, 2018). Late reports undermine governance since things change before reports can be summarized (Laudon and Laudon, 2021). The informal coordination does not travel linearly as volume increases (Sommerville, 2016).

3.6.2 In conclusion on weaknesses
Such weaknesses are structural and compound. There is a need to have coordinated digital redesign that can bring about calculable improvements in service, finance, and governance.

Table 3.1: Shortfalls of the Current System and ARMS Responses
Shortfall	Operating Impact	ARMS Response
Disjointed customer and vehicle history	Repetition of data capture; poor service continuity	Centralized master data with controlled access across branches
No end-to-end job visibility	Difficulty tracking job status; poor queue control	Digital job tracking with defined states and timestamps
Manual parts coordination	Longer service cycles; frequent emergency orders	Integrated parts request system with real-time stock visibility and transfer workflow
Retrospective warranty documentation	Increased claim rejections; high administrative burden	Structured data capture with automated generation of warranty support packs
Sluggish management reporting	Delayed decision-making and intervention	Real-time transaction processing with KPI dashboards and scheduled reports
Informal coordination and inconsistent processes	Variability in service quality across shifts and branches	Standardized workflows, defined roles, and exception handling procedures

3.7 Assess the options (see feasibility analysis)
In Chapter 2, we compare the alternatives to the criteria of feasibility and consider contextual fit, depth of integration, control, cost profile, risk, and time to value (Satzinger, Jackson and Burd, 2016; Laudon and Laudon, 2021).

Table 3.2: Alternative comparison criteria.
Criterion	Meaning in This Project
Contextual fit	Alignment with multi-branch operations, inter-branch transfers, and franchise warranty requirements
Integration level	Unified management of customers, vehicles, job cards, parts, billing, and reporting
Controllability and 
responsiveness	Ability to adapt quickly to changes in operational rules and business processes
Cost profile	Consideration of both initial investment and ongoing operational costs (total cost of ownership)
Risk exposure	Risks related to system migration, vendor lock-in, implementation, and operational disruption
Time to value	Speed at which measurable improvements and benefits are realized.


3.7.1 Outsource
Outsourcing or a COTS solution can help us with a first deployment in time and transfer the maintenance to an outsourcer. Nevertheless, it is not the desired solution with ARMS since multi-franchise and inter-branch logic might not be applicable to a generic product, which will result in workarounds and further fragmentation (Satzinger, Jackson and Burd, 2016). Approval, transfer, and audit trails control are also weaker than in a purpose-built core. Reoccurring license and integration charges also have to be considered against the gradual in-house development outlined in Chapter 2. Vendor roadmaps may restrict the rate at which local rules may evolve.

3.7.2 Improvement
Stricter processes and light digital tools are low-disruption yet they do not eliminate the structural disintegration; the common data backbone is still necessary (Hammer and Champy, 2006). Without being fully integrated, inter-branch visibility, unified history, and live workshop state cannot be assured. Although initial expenditure is less, the cost of further deferral, warranty repairs, and manual documentation are still very high, and thus the seemingly inexpensive path may ultimately cost us in terms of operation (Laudon and Laudon, 2021).

3.7.3 Development 
A single logical data model (PostgreSQL, per Chapter 2) became the best fit solution to the requirement of CROCO Motors to have a single transaction trail using branches, parts, warranty, and reporting as ARMS is built as a single integrated system (IEEE, 2018; Pohl and Rupp, 2011). In comparison to outsourcing, Chapter 2 sets a limited one-time implementation cost and net go-live benefit, and does not perpetrate core differentiators like intra-branch parts and warranty packs with perpetual dependency pricing. Development addresses recurring losses caused by delay and manual consolidation by automation and central data, which is consistent with the benefits management as compared to an improvement-only approach (Ward and Daniel, 2012). The feasibility study in terms of technical, economic, social and operational areas is thus advocacy in development where feasibility is transformed into a definite specification baseline.

The following flowchart illustrates the decision-making process used to select the optimal implementation path for the Automotive Repair Management System. It considers local workflow fit, cross-branch data integration, and overall feasibility across technical, economic, social, and operational dimensions.
 
Figure 3.7: Feasibility Decision Flowchart for ARMS Implementation



3.8 Requirements analysis
Here we are addressing the omissions in Section 3.6. The functional information and a use-case diagram are in 3.8.1 3.8.2 contains the non-functional constraints.  

3.8.1 Functional requirements  
The system must perform a variety of tasks: 
1.	Customer and vehicle registration with unique IDs, cross-branch access.
2.	Creation, assignment and tracking of digital job cards, start to finish.
3.	Part support, assign and technology notes in structured form.
4.	parts request, approval, reservation and inter-branch moves; 
5.	Invoice and service summary at end of job.
6.	6) warranty support documentation with audit fields.
7.	Provide managers with dashboards and periodic reports.
8.	Implement authentication and role-based authorization and audit logs; and (10)  

It can be traced to Section 3.6. Requirements 1-3 aim at intake, assignment and visibility. Part requirement 5 addresses part bottlenecks. Closure is associated to billing in requirement 2 and 6. Warranty and audit Requirement 7 and 10 respond to the need. Requirement 8 addresses the issue of delay in reporting. Sensitive updates are done in requirement 9.

The following diagram shows key system actors and their interactions with the proposed system, illustrating roles, responsibilities, and major use cases from service initiation to customer release and warranty processing.
 
Figure 3.8: Use Case Diagram for the Proposed ARMS

The following flowchart presents the “to-be” workflow of the proposed Automotive Repair Management System, showing the stepwise progression from customer check-in, digital job card creation, parts handling, repair, quality control, and billing, to customer release and warranty documentation.
 
Figure 3.9: Supporting Flowchart of Proposed (To-Be) Process Overview


3.8.2 Non-functional requirements
Non-functional requirements define quality constraints for deployment and operation of the proposed system (ISO/IEC, 2011; IEEE, 2018). They ensure that the system is not only functional but also performant, reliable, secure, and maintainable. Key non-functional requirements for ARMS include:
Performance
	Typical transactions should respond within approximately three seconds under normal load. 
	Dashboards should refresh on a near-real-time interval where necessary. 
Availability and Reliability
	High availability is targeted during service hours. 
	Daily backups and tested restore procedures must be implemented. 
Security and Privacy
	Role-based access control with strong authentication policies. 
	Audit logs for critical actions. 
	Compliance with applicable data protection regulations. 
Usability
	Role-specific screens with shallow navigation. 
	Consistent form layouts to limit user errors. 
Scalability
	Support additional branches and higher workloads without redesigning the core system. 
Maintainability
	Modular system architecture. 
	Documented interfaces and formal change control procedures. 
Interoperability
	Export formats and API-ready integration points for external systems. 

Table 3.3: Non-Functional Themes Mapped to ISO/IEC 25010
ARMS Theme	Primary ISO/IEC 25010 Characteristics
Performance	Performance efficiency
Availability and Reliability	Reliability; performance efficiency
Security and Privacy	Security
Usability	Usability
Scalability	Performance efficiency; compatibility
Maintainability	Maintainability
Interoperability	Compatibility; portability

3.9 Conclusion
This chapter examined the CROCO Motors service environment based on the various sources of evidence and found that the structural weaknesses were the efficiency, visibility, and quality of compliance. Manual coordination and fragmented records are important to workflows. The chapter deployed systems analysis and practice of requirements engineering (Satzinger, Jackson and Burd, 2016; IEEE, 2018; Pohl and Rupp, 2011), triangulation (Yin, 2018), and made inferences of the pain points using data quality and process integration perspectives (Wang and Strong, 1996; Hammer and Champy, 2006). The evaluation of alternatives confirmed that phased custom development is the most suitable alternative to outsource and improvement-only alternatives, as is consistent with Chapter 2. Chapter 4 (Design Phase) is being given the specification base by functional and non-functional requirements.



 
REFERENCES
Bowen, G.A. (2009) 'Document analysis as a qualitative research method', Qualitative Research Journal, 9(2), pp. 27-40. Available at: https://doi.org/10.3316/QRJ0902027 (Accessed: 19 March 2026).
DeLone, W.H. and McLean, E.R. (2003) 'The DeLone and McLean model of information systems success: a ten-year update', Journal of Management Information Systems, 19(4), pp. 9-30. Available at: https://doi.org/10.1080/07421222.2003.11045748 (Accessed: 19 March 2026).
Dillman, D.A., Smyth, J.D. and Christian, L.M. (2014) Internet, phone, mail, and mixed-mode surveys: the tailored design method. 4th edn. Hoboken, NJ: John Wiley and Sons.
Hammer, M. and Champy, J. (2006) Reengineering the corporation: a manifesto for business revolution. Rev. edn. London: HarperCollins Business.
Heeks, R. (2002) 'Information systems and developing countries: failure, success, and improvisation', The Information Society, 18(2), pp. 101-112. Available at: https://doi.org/10.1080/01972240290075039 (Accessed: 19 March 2026).
IEEE (2018) ISO/IEC/IEEE 29148:2018 Systems and software engineering - Life cycle processes - Requirements engineering. Available at: https://standards.ieee.org/standard/29148-2018.html (Accessed: 19 March 2026).
ISO/IEC (2011) ISO/IEC 25010:2011 Systems and software engineering - Systems and software Quality Requirements and Evaluation (SQuaRE) - System and software quality models. Available at: https://www.iso.org/standard/35733.html (Accessed: 19 March 2026).
Kotter, J.P. (1996) Leading change. Boston, MA: Harvard Business School Press.
Kvale, S. and Brinkmann, S. (2009) InterViews: learning the craft of qualitative research interviewing. 2nd edn. Los Angeles, CA: Sage Publications.
Laudon, K.C. and Laudon, J.P. (2021) Management information systems: managing the digital firm. 16th edn. Harlow: Pearson.
Marshall, C. and Rossman, G.B. (2016) Designing qualitative research. 6th edn. Thousand Oaks, CA: Sage Publications.
Pohl, K. and Rupp, C. (2011) Requirements engineering fundamentals: a study guide for the certified professional for requirements engineering exam - Foundation level - IREB compliant. 1st edn. Rockwall, TX: Rocky Nook.

Satzinger, J.W., Jackson, R.B. and Burd, S.D. (2016) Systems analysis and design in a changing world. 7th edn. Boston, MA: Cengage Learning.
Saunders, M., Lewis, P. and Thornhill, A. (2019) Research methods for business students. 8th edn. Harlow: Pearson.
Sommerville, I. (2016) Software engineering. 10th edn. Harlow: Pearson.
Wang, R.Y. and Strong, D.M. (1996) 'Beyond accuracy: what data quality means to data consumers', Journal of Management Information Systems, 12(4), pp. 5-33. Available at: https://doi.org/10.1080/07421222.1996.11518099 (Accessed: 19 March 2026).
Ward, J. and Daniel, E. (2012) Benefits management: how to increase the business value of your IT projects. 2nd edn. Chichester: John Wiley and Sons.
Yin, R.K. (2018) Case study research and applications: design and methods. 6th edn. Thousand Oaks, CA: SAGE Publications.



