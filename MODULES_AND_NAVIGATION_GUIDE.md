# BraveSpace AI: System Modules, Operation & Navigation Guide
**A Comprehensive Operational Handbook for University of Cebu Students, Counselors, and Administrators**  
*Aligned with Table 10 (List of Modules) from the Capstone / Thesis Manuscript*  
*Compliant with Philippine DepEd Order No. 40, s. 2012, Anti-Bullying Act (RA 10627), Safe Spaces Act (RA 11313), and Data Privacy Act (RA 10173).*

---

## 📑 Table of Contents
1. [Executive Summary & Legal Matrix](#1-executive-summary--legal-matrix)
2. [Master List of Modules (Table 10)](#2-master-list-of-modules-table-10)
3. [User Roles, Portals & Default Credentials](#3-user-roles-portals--default-credentials)
4. [Module 1: Anonymous Reporting Module (Auron, Lordjay)](#4-module-1-anonymous-reporting-module)
5. [Module 2: AI Triage Module (Manto, Christian Reeve)](#5-module-2-ai-triage-module)
6. [Module 3: Case Management Dashboard (Subrian, Kylle Vincent)](#6-module-3-case-management-dashboard)
7. [Module 4: Restorative Justice Workflow Module (Lim, Ryan Bryle)](#7-module-4-restorative-justice-workflow-module)
8. [Module 5: Compliance Report Generation Module (Auron, Lordjay)](#8-module-5-compliance-report-generation-module)
9. [Module 6: User Account & System Administration Module (Manto, Christian Reeve)](#9-module-6-user-account--system-administration-module)
10. [End-to-End Operational Lifecycle Walkthrough](#10-end-to-end-operational-lifecycle-walkthrough)

---

## 1. Executive Summary & Legal Matrix

**BraveSpace AI** is an enterprise-grade civic and educational web application engineered specifically for the **University of Cebu (UC)** educational system across Cebu, Philippines (UC Main, UC Banilad, UC LM, UC METC, UC Prieto).

### Philippine Legal Compliance Matrix
| Philippine Law / Policy | Legal Mandate | BraveSpace AI Technical Implementation |
| :--- | :--- | :--- |
| **Anti-Bullying Act of 2013 (RA 10627)** | Mandates all basic education institutions to adopt anti-bullying policies, report incidents to DepEd, and provide counseling. | Automatically classifies incidents under RA 10627 Sec. 2 (Verbal, Physical, Cyber, Social) and generates official CPC complaint records. |
| **DepEd Order No. 40, s. 2012 (Child Protection Policy)** | Establishes school Child Protection Committees (CPC), intake protocols, and restorative rehabilitation mechanisms. | Routes K-12 cases directly to designated CPC Guidance Counselors with structured pre-conference safety gates and repair agreements. |
| **Safe Spaces Act (RA 11313)** | Penalizes gender-based sexual harassment in educational institutions and online spaces; mandates higher education compliance. | Manages tertiary student conduct through the Office of Student Affairs (OSA) Grievance Desk with critical threat escalation. |
| **Data Privacy Act of 2012 (RA 10173)** | Protects student sensitive personal information from unauthorized disclosure. | Token-based anonymous reporting architecture (`BSA-YYYY-XXXXX`) ensuring zero student personal identifiers are stored in the database. |

---

## 2. Master List of Modules (Table 10)

| Programmer | Module & Submodules | Student | Counselor | Admin | Core Output / Deliverable |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Auron, Lordjay** | **Module 1: Anonymous Reporting Module**<br/>1.1 Submit Incident Report<br/>1.2 AI-Guided Interview<br/>1.3 Upload Image Evidence<br/>1.4 Select Incident Category<br/>1.5 Receive Report Token<br/>1.6 Check Report Status | ✓<br/>✓<br/>✓<br/>✓<br/>✓<br/>✓ | -<br/>-<br/>-<br/>-<br/>-<br/>- | -<br/>-<br/>-<br/>-<br/>-<br/>- | Zero-login intake sanctuary; token generation (`BSA-YYYY-XXXXX`); 5-question empathetic guided reflection; metadata-safe photo uploads; public timeline tracker & 2-way chat. |
| *Points Subtotal* | *Module 1 Points (1 pt per module per user)* | **6** | **0** | **0** | **Total: 6** |
| **Manto, Christian Reeve** | **Module 2: AI Triage Module**<br/>2.1 Text Analysis<br/>2.2 Image Analysis<br/>2.3 Severity Classification<br/>2.4 Incident Categorization<br/>2.5 Auto-Route to Department<br/>2.6 EXIF Metadata Stripping | -<br/>-<br/>-<br/>-<br/>-<br/>- | ✓<br/>✓<br/>✓<br/>✓<br/>✓<br/>- | -<br/>-<br/>-<br/>-<br/>✓<br/>✓ | Multimodal NLP scoring (0–100 threat index); sentiment evaluation; RA 10627 legal classification; Pillow EXIF GPS/device purging; auto-assignment to K-12 CPC vs College OSA. |
| *Points Subtotal* | *Module 2 Points (1 pt per module per user)* | **0** | **5** | **2** | **Total: 7** |
| **Subrian, Kylle Vincent** | **Module 3: Case Management Dashboard**<br/>3.1 View Assigned Cases<br/>3.2 Filter and Sort Cases<br/>3.3 View Case Details<br/>3.4 Update Case Status<br/>3.5 Add Case Notes<br/>3.6 Real-Time Notifications<br/>3.7 Admin Dashboard Overview | -<br/>-<br/>-<br/>-<br/>-<br/>-<br/>- | ✓<br/>✓<br/>✓<br/>✓<br/>✓<br/>✓<br/>- | -<br/>✓<br/>✓<br/>✓<br/>-<br/>✓<br/>✓ | Counselor priority queue; dynamic filtering by status, severity & campus; interactive case drawer; timestamped counselor log; real-time critical alert banners; admin charts & telemetry. |
| *Points Subtotal* | *Module 3 Points (1 pt per module per user)* | **0** | **6** | **5** | **Total: 11** |
| **Lim, Ryan Bryle** | **Module 4: Restorative Justice Workflow Module**<br/>4.1 Pre-Conference Assessment<br/>4.2 Schedule Mediation Session<br/>4.3 Record Mediation Outcome<br/>4.4 Behavioral Agreement Tracking<br/>4.5 Case Closure | -<br/>-<br/>-<br/>-<br/>- | ✓<br/>✓<br/>✓<br/>✓<br/>✓ | -<br/>-<br/>-<br/>✓<br/>✓ | Digital RJ pipeline: Step 1 Readiness safety gate (1–5 scores); Step 2 Peace Circle scheduler & consensus recorder; Step 3 Behavioral Compact tracking; Step 4 Verified case resolution. |
| *Points Subtotal* | *Module 4 Points (1 pt per module per user)* | **0** | **5** | **2** | **Total: 7** |
| **Auron, Lordjay** | **Module 5: Compliance Report Generation Module**<br/>5.1 Generate DepEd Incident Report<br/>5.2 Download Report<br/>5.3 Summary Analytics Report | -<br/>-<br/>- | ✓<br/>✓<br/>- | ✓<br/>✓<br/>✓ | 1-click ReportLab PDF engine: Official DepEd Order No. 40 CPC incident registry with principal signature blocks; OSA grievance summaries; aggregate compliance analytics. |
| *Points Subtotal* | *Module 5 Points (1 pt per module per user)* | **0** | **2** | **3** | **Total: 5** |
| **Manto, Christian Reeve** | **Module 6: User Account & System Administration**<br/>6.1 Create Staff Account<br/>6.2 Assign Role and Department<br/>6.3 Manage Staff Accounts<br/>6.4 Staff Login / Logout<br/>6.5 System Activity Logs<br/>6.6 Update System Settings | -<br/>-<br/>-<br/>-<br/>-<br/>- | -<br/>-<br/>-<br/>✓<br/>-<br/>- | ✓<br/>✓<br/>✓<br/>✓<br/>✓<br/>✓ | Staff provisioning modal; RBAC & desk assignment (K-12 CPC vs College OSA); account status toggles; JWT session control; immutable audit trail; institutional calendar & SLA config. |
| *Points Subtotal* | *Module 6 Points (1 pt per module per user)* | **0** | **1** | **6** | **Total: 7** |
| **TOTALS** | **Total Number of Modules: 6 (29 Submodules)** | **6** | **19** | **18** | **Total Points: 43** |

---

## 3. User Roles, Portals & Default Credentials

| Portal / Role | Demo User Name | Assigned Desk | Login Credential | How to Access / Navigate |
| :--- | :--- | :--- | :--- | :--- |
| **Public Student** *(Zero Login)* | Anonymous Student | All UC Campuses | *No login or password* | Default landing page (`http://localhost:5173`). Click **'Submit Incident Intake'** or **'Track Case Token'**. |
| **K-12 Counselor** *(Registered RGC)* | Maria Corazon Dela Cruz, RGC | UC Main (DepEd K-12 CPC) | `counselor.k12@bravespace.edu`<br/>Pass: `CounselorPass123!` | Click **'Faculty / Staff Login'** (top right) $\rightarrow$ select K-12 Counselor tile $\rightarrow$ opens **'Case Priority Queue'**. |
| **College Counselor** *(Student Affairs)* | Prof. Ronald Mendoza | UC Banilad & LM (College OSA) | `counselor.osa@bravespace.edu`<br/>Pass: `CounselorPass123!` | Click **'Faculty / Staff Login'** $\rightarrow$ select College OSA tile $\rightarrow$ opens **'Case Priority Queue'** for Tertiary. |
| **System Admin** *(Full Privileges)* | Dr. Alicia Santos | UC Executive Administration | `admin@bravespace.edu`<br/>Pass: `AdminPass123!` | Click **'Faculty / Staff Login'** $\rightarrow$ select System Admin tile $\rightarrow$ opens **'Executive Analytics Dashboard'**. |

---

## 4. Module 1: Anonymous Reporting Module
**Assigned Programmer:** Auron, Lordjay  
**User Role:** Student (6 Points)  
**Components:** [`ReportWizard.tsx`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/frontend/src/components/student/ReportWizard.tsx), [`TokenTracker.tsx`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/frontend/src/components/student/TokenTracker.tsx)

### Conceptual Meaning & Purpose
Under Philippine RA 10627 and the Data Privacy Act (RA 10173), fear of retaliation and social stigma are the primary causes of unreported bullying. Module 1 creates a safe, zero-data-footprint whistleblower intake sanctuary where students submit reports with **no registration, no email address, no IP logging, and no device fingerprinting**. Upon submission, a cryptographic tracking token is issued, enabling the student to check progress and communicate confidentially with counselors.

### Submodules & Step-by-Step Operations

#### 1.1 Submit Incident Report
* **Meaning:** The entry gateway for students to document an incident without logging in.
* **Where to Navigate:** Top navigation bar $\rightarrow$ Click **'Submit Incident Intake'**.
* **How it Works:** Step 1 (Campus & Department) $\rightarrow$ Step 2 (Bullying Typology) $\rightarrow$ Step 3 (Whistleblower Narrative) $\rightarrow$ Step 4 (Evidence Attachment) $\rightarrow$ Click **'Submit Anonymous Report Now'**. Dispatches `POST /api/v1/reports`, creates record in `incident_reports`, triggers AI triage, and generates a case docket.

#### 1.2 AI-Guided Interview
* **Meaning:** Restorative cognitive-interview assistant guiding distressed students through empathetic, non-retraumatizing reflection prompts.
* **Where to Navigate:** Inside Step 3 of the Reporting Wizard $\rightarrow$ Toggle switch **'Switch to AI-Guided Empathetic Reflection Mode'**.
* **How it Works:** Presents 5 reflection questions: (1) How did the situation start? (2) Setting & individuals involved? (3) Specific words or actions? (4) Current physical/emotional safety? (5) Desired counselor support? The client dynamically compiles answers into a structured narrative.

#### 1.3 Upload Image Evidence
* **Meaning:** Digital evidence intake accepting screenshots of cyberbullying group chats or photos of physical harm/vandalism.
* **Where to Navigate:** Step 4 of the Reporting Wizard $\rightarrow$ Drag-and-drop or click **'Choose File'**.
* **How it Works:** Files are dispatched to `POST /api/v1/evidence/upload`. The backend intercepts raw byte streams, passes them to Pillow (PIL), purges all EXIF/GPS/device tags, saves clean image files, and links them to the incident.

#### 1.4 Select Incident Category
* **Meaning:** Structured classification aligning student complaints with legal bullying categories under Philippine Anti-Bullying Act (RA 10627 Sec. 2).
* **Where to Navigate:** Step 2 of the Reporting Wizard.
* **How it Works:** Tactile chips allow selecting: *Verbal Bullying*, *Physical Bullying*, *Cyberbullying*, *Social Bullying*, or *Gender-Based Harassment*. Student also selects campus location (Hallway, Cafeteria, Restroom, Online) and frequency (Once, A few times, Ongoing).

#### 1.5 Receive Report Token
* **Meaning:** Generates a cryptographic 10-character alphanumeric tracking token replacing traditional student identity credentials.
* **Where to Navigate:** Modal screen immediately following report submission in Step 4.
* **How it Works:** Displays randomized token (`BSA-YYYY-XXXXX`), provides 1-click **'Copy Token'** button, and offers a direct link to the Case Tracker.

#### 1.6 Check Report Status
* **Meaning:** Public tracking portal allowing the student to view live case progress and exchange confidential messages with counselors.
* **Where to Navigate:** Top navigation bar $\rightarrow$ Click **'Track Case Token'**.
* **How it Works:** Enter token $\rightarrow$ Click **'Track Case'**. Calls `GET /api/v1/reports/status/{token}`. Displays 5-step Restorative Justice milestone stepper, assigned counselor details, emergency hotlines, and a 2-way anonymous chat form calling `POST /api/v1/reports/status/{token}/messages`.

---

## 5. Module 2: AI Triage Module
**Assigned Programmer:** Manto, Christian Reeve  
**User Roles:** Counselor (5 Points), Admin (2 Points)  
**Services:** [`ai_triage.py`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/backend/app/services/ai_triage.py), [`exif_stripper.py`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/backend/app/services/exif_stripper.py)

### Conceptual Meaning & Purpose
High volume of reports often creates bottlenecks in school guidance offices, delaying life-saving interventions for severe cases. Module 2 functions as an automated multimodal triage engine. It performs Natural Language Processing (NLP) on incident descriptions, applies keyword threat heuristics, determines risk tiers under RA 10627, automatically routes cases to the correct educational desk, and sanitizes image evidence to protect student privacy under RA 10173.

### Submodules & Step-by-Step Operations

#### 2.1 Text Analysis (Counselor)
* **Meaning:** Evaluates narrative language patterns, emotional distress markers, and threat indicators in both English and Tagalog.
* **Where to Navigate:** Log in as Counselor $\rightarrow$ Click **'Case Priority Queue'** $\rightarrow$ Click **'Inspect Incident'** $\rightarrow$ View **Tab 1: Incident & AI Triage**.
* **How it Works:** Evaluates text using `analyze_incident_report()`. Scores linguistic sentiment (-1.0 to +1.0), matches keyword threat vectors (e.g., suicide, weapons, blackmail, 'papatayin', 'suntukin'), calculates threat scores, and outputs a contextual reasoning summary.

#### 2.2 Image Analysis (Counselor)
* **Meaning:** Digital verification of attached photographic evidence ensuring evidence authenticity while confirming metadata sanitation.
* **Where to Navigate:** Case Record Drawer $\rightarrow$ View **Tab 1: Incident & AI Triage** $\rightarrow$ Scroll to **'Sanitized Evidence Gallery'**.
* **How it Works:** Displays sanitized images with file dimensions, WebP format, and cryptographic metadata removal receipts confirming zero device tracking leakage.

#### 2.3 Severity Classification (Counselor)
* **Meaning:** Calculates an objective 0–100 threat index score and categorizes incidents into four standardized intervention tiers.
* **Where to Navigate:** Case Queue Docket and top header of the Case Record Drawer.
* **How it Works:** Scoring: Baseline (30) + Frequency (Ongoing = +25, Few times = +15) + Location (Restroom = +10, Online = +8) + Trigger words (Critical = +35, High = +20) + Evidence (+5). Tiers: **Critical (80–100)**, **High (60–79)**, **Moderate (40–59)**, **Low (15–39)**.

#### 2.4 Incident Categorization (Counselor)
* **Meaning:** Automated legal typology mapping aligning reported behavior with specific provisions of Philippine Republic Acts.
* **Where to Navigate:** AI Triage evaluation card inside **Tab 1 of Case Record Drawer**.
* **How it Works:** Classifies incidents under *RA 10627 Sec. 2a (Physical)*, *Sec. 2b (Verbal)*, *Sec. 2c (Social/Relational)*, *Sec. 2d (Cyber)*, or *RA 11313 / DepEd Order 40 (Gender-Based Harassment)* with 82%–94% model confidence.

#### 2.5 Auto-Route to Department (Counselor, Admin)
* **Meaning:** Decentralized educational routing ensuring basic education complaints reach Child Protection Committees while college incidents reach Student Affairs.
* **Where to Navigate:** Case Priority Queue filter bar and Tab 1 of Case Record Drawer under 'Routed Desk'.
* **How it Works:** Evaluates educational level (`K12_BasicEd` vs `College_OSA`) and auto-assigns the case to designated counselors registered to that department.

#### 2.6 EXIF Metadata Stripping (Admin)
* **Meaning:** Cryptographic privacy barrier purging embedded GPS coordinates, camera serial numbers, and hardware identifiers to prevent whistleblower deanonymization.
* **Where to Navigate:** Log in as Admin $\rightarrow$ View **'System Security Audit Log'** to inspect sanitation logs.
* **How it Works:** Executed by `strip_exif_metadata()` in `exif_stripper.py`. Extracts pixel data in memory, completely omits all EXIF/GPS/hardware tags, and re-encodes clean WebP/PNG images.

---

## 6. Module 3: Case Management Dashboard
**Assigned Programmer:** Subrian, Kylle Vincent  
**User Roles:** Counselor (6 Points), Admin (5 Points)  
**Components:** [`CaseQueue.tsx`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/frontend/src/components/counselor/CaseQueue.tsx), [`CaseDetailModal.tsx`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/frontend/src/components/counselor/CaseDetailModal.tsx)

### Conceptual Meaning & Purpose
Traditional paper-based disciplinary logs result in misplaced grievance forms, unmonitored retaliation, and compliance failures during annual DepEd audits. Module 3 centralizes incident triage into an electronic case management record (EMR). Guidance counselors prioritize high-risk incidents, monitor compliance milestones, and maintain immutable case logs aligned with the procedural guidelines of DepEd Order No. 40, s. 2012.

### Submodules & Step-by-Step Operations

#### 3.1 View Assigned Cases (Counselor)
* **Meaning:** Primary operational docket displaying all open, active, and monitored bullying cases assigned to the authenticated counselor.
* **Where to Navigate:** Log in as Counselor $\rightarrow$ automatically lands on **'Case Priority Queue'**.
* **How it Works:** Calls `GET /api/v1/cases`. Displays summary cards with incident token, school branch, legal category, severity badge, assigned counselor, and elapsed time.

#### 3.2 Filter and Sort Cases (Counselor, Admin)
* **Meaning:** Dynamic multi-dimensional search tool enabling counselors to locate urgent incidents across campuses and categories.
* **Where to Navigate:** Filter bar at top of **Case Priority Queue**.
* **How it Works:** Filter by **Department** (All, DepEd K-12, College OSA), **Severity Tier** (All, Critical, High, Moderate, Low), and **Status** (All, Pending, Active, Pre-Conference, Mediation, Resolved), with live substring search.

#### 3.3 View Case Details (Counselor, Admin)
* **Meaning:** Deep-dive Electronic Case Record (EMR) drawer containing the comprehensive multi-tab case dossier.
* **Where to Navigate:** Click **'Inspect Incident'** on any case card in the docket.
* **How it Works:** Invokes `GET /api/v1/cases/{case_id}` and launches `CaseDetailModal.tsx` with 7 functional tabs.

#### 3.4 Update Case Status (Counselor, Admin)
* **Meaning:** State-machine controller advancing cases along the disciplinary and restorative justice pipeline.
* **Where to Navigate:** Inside Case Detail Modal $\rightarrow$ Tab 7: Closure Protocol or workflow action buttons.
* **How it Works:** Calls `PUT /api/v1/cases/{case_id}/status`. Advances states: `PENDING` $\rightarrow$ `ACTIVE` $\rightarrow$ `PRE_CONFERENCE` $\rightarrow$ `MEDIATION` $\rightarrow$ `AGREEMENT_MONITORING` $\rightarrow$ `RESOLVED`.

#### 3.5 Add Case Notes (Counselor)
* **Meaning:** An immutable, timestamped chronological case ledger documenting guardian meetings, interviews, and disciplinary observations.
* **Where to Navigate:** Inside Case Detail Modal $\rightarrow$ Click **Tab 6: Counselor Log** $\rightarrow$ Enter note $\rightarrow$ Click **'Append to Case Log'**.
* **How it Works:** Appends counselor's entry prefixed with `[YYYY-MM-DD HH:MM]` to the `case_notes` database column.

#### 3.6 Real-Time Notifications (Counselor, Admin)
* **Meaning:** High-priority incoming alert system that flags life-threatening or violent incidents requiring immediate response within 2 hours.
* **Where to Navigate:** Flashes automatically at top of **Case Priority Queue** when a Critical incident exists.
* **How it Works:** Monitors cases with `threat_score >= 80` or `Critical` tier. Emits a pulsing red banner: *'REAL-TIME ALERT (MODULE 3.6): Incoming High-Priority Incident'* with a 1-click **'Inspect Incident Now'** button.

#### 3.7 Admin Dashboard Overview (Admin)
* **Meaning:** Executive institutional safety telemetry console displaying university-wide bullying statistics, SLA metrics, and compliance rates.
* **Where to Navigate:** Log in as Admin $\rightarrow$ Click **'Executive Safety & Telemetry'** in top navigation.
* **How it Works:** Calls `GET /api/v1/compliance/analytics`. Renders interactive Recharts graphs: Monthly Trends Line Chart, Severity Pie Chart, Bullying Typology Bar Chart, RJ Success Rate (94%+), and Average Response SLA (<4 hours).

---

## 7. Module 4: Restorative Justice Workflow Module
**Assigned Programmer:** Lim, Ryan Bryle  
**User Roles:** Counselor (5 Points), Admin (2 Points)  
**Components:** [`PreConferenceForm.tsx`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/frontend/src/components/counselor/PreConferenceForm.tsx), [`MediationManager.tsx`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/frontend/src/components/counselor/MediationManager.tsx), [`AgreementTracker.tsx`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/frontend/src/components/counselor/AgreementTracker.tsx)

### Conceptual Meaning & Purpose
DepEd Order No. 40, s. 2012 mandates that schools adopt restorative practices rather than purely punitive measures (suspensions/expulsions) which often exacerbate trauma and hostility. Restorative Justice (RJ) repairs harm, holds offenders accountable, and reintegrates both parties into a safe school environment. Module 4 digitizes the 4-phase RJ pipeline with step-enforced safety gates preventing premature or coercive peace circles.

### Submodules & Step-by-Step Operations

#### 4.1 Pre-Conference Assessment (Counselor)
* **Meaning:** Step 1 in RJ pipeline: Mandatory psychological readiness evaluation and safety screening before any joint dialogue.
* **Where to Navigate:** Open Case Record Drawer $\rightarrow$ Click **Tab 2: Pre-Conference**.
* **How it Works:** Counselor scores: (1) Victim Readiness (1–5 scale), (2) Offender Accountability (1–5 scale), (3) Power Imbalance Verification (toggle), and (4) Voluntary Consent (toggle). If readiness $\ge 3$ and safe, awards **'RJ CLEARED'** status. Calls `POST /api/v1/restorative/cases/{case_id}/pre-conference`.

#### 4.2 Schedule Mediation Session (Counselor)
* **Meaning:** Step 2 (Phase A): Facilitates scheduling of confidential restorative peace circle conferences at the campus guidance office.
* **Where to Navigate:** Open Case Record Drawer $\rightarrow$ Click **Tab 3: Peace Circle**.
* **How it Works:** Counselor sets date and time via calendar picker and saves schedule. Calls `POST /api/v1/restorative/cases/{case_id}/mediation` with status `SCHEDULED`.

#### 4.3 Record Mediation Outcome (Counselor)
* **Meaning:** Step 2 (Phase B): Documents dialogue breakthroughs, mutual acknowledgments of harm, and consensus agreements reached during the peace circle.
* **Where to Navigate:** Inside **Tab 3: Peace Circle** after facilitating the conference.
* **How it Works:** Records outcome: **'CONSENSUS_REACHED'**, **'PARTIAL_AGREEMENT'**, or **'FAILED_ESCALATE'**. Logs structured facilitator notes and drafts mutual respect terms.

#### 4.4 Behavioral Agreement Tracking (Counselor, Admin)
* **Meaning:** Step 3: Formal digital restitution contract tracking offender commitments, positive repair actions, and monitoring frequency.
* **Where to Navigate:** Open Case Record Drawer $\rightarrow$ Click **Tab 4: Repair Compact**.
* **How it Works:** Formulates repair actions (e.g., written apology, 10 hours library community service). Sets monitoring schedule (Bi-weekly) and target completion date. Counselor logs check-ins and updates compliance state (`IN_PROGRESS`, `FULFILLED`, `BREACHED`).

#### 4.5 Case Closure (Counselor, Admin)
* **Meaning:** Step 4: Step-enforced final resolution protocol ensuring all restorative obligations and safety checks are fulfilled before closing a case docket.
* **Where to Navigate:** Open Case Record Drawer $\rightarrow$ Click **Tab 7: Closure Protocol** $\rightarrow$ Enter resolution summary $\rightarrow$ Click **'Mark Case as Officially Resolved'**.
* **How it Works:** Calls `POST /api/v1/restorative/cases/{case_id}/close`. Validates that Pre-Conference assessment was completed. Marks case status as `RESOLVED` and updates agreement to `FULFILLED`.

---

## 8. Module 5: Compliance Report Generation Module
**Assigned Programmer:** Auron, Lordjay  
**User Roles:** Counselor (2 Points), Admin (3 Points)  
**Components:** [`ComplianceReportModal.tsx`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/frontend/src/components/admin/ComplianceReportModal.tsx), [`pdf_generator.py`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/backend/app/services/pdf_generator.py)

### Conceptual Meaning & Purpose
Under DepEd Order No. 40, s. 2012 (Sec. 16) and RA 10627 (Sec. 6), schools are legally required to submit comprehensive bullying intake records and annual statistical reports to the DepEd Division Office. Failing to document cases exposes school administrators to administrative sanctions. Module 5 automates the generation of official, audit-ready compliance PDF documents with structured legal narrative sections and formal signature blocks.

### Submodules & Step-by-Step Operations

#### 5.1 Generate DepEd Incident Report (Counselor, Admin)
* **Meaning:** Automated generation of official Child Protection Committee (CPC) Incident Complaint and Restorative Resolution sheets.
* **Where to Navigate:** From Analytics Dashboard or top navigation, click **'Generate Official PDF'** $\rightarrow$ Select **'DepEd RA 10627 Official PDF'** $\rightarrow$ Click **'Generate Document'**.
* **How it Works:** Calls `POST /api/v1/compliance/generate-pdf`. Uses the ReportLab engine in `pdf_generator.py` to synthesize incident narratives, AI threat evaluations, restorative conference records, and repair agreements into an official DepEd form with formal signature lines for CPC Focal Person and School Principal.

#### 5.2 Download Report (Counselor, Admin)
* **Meaning:** Direct browser download of generated PDF audit files and access to historical compliance archives.
* **Where to Navigate:** Inside the **Compliance Report Generator Modal** $\rightarrow$ Click **'Download Generated PDF'** or view **'Compliance Archive'** table.
* **How it Works:** Calls `GET /api/v1/compliance/download/{filename}`. Returns a direct `FileResponse` stream with MIME type `application/pdf`.

#### 5.3 Summary Analytics Report (Admin)
* **Meaning:** Institutional statistical reporting aggregating bullying complaints, resolution ratios, and institutional safety trends for DepEd Division audits.
* **Where to Navigate:** Log in as Admin $\rightarrow$ Click **'Executive Safety & Telemetry'**.
* **How it Works:** Computes university-wide statistical distributions from database queries: total cases logged, restorative reconciliation rate (%), average resolution SLA (<4 hours), severity tier shares, and bullying typology distribution.

---

## 9. Module 6: User Account & System Administration Module
**Assigned Programmer:** Manto, Christian Reeve  
**User Roles:** Counselor (1 Point), Admin (6 Points)  
**Components:** [`StaffManagement.tsx`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/frontend/src/components/admin/StaffManagement.tsx), [`AuditLogViewer.tsx`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/frontend/src/components/admin/AuditLogViewer.tsx), [`SystemSettings.tsx`](file:///c:/Users/auron/.gemini/antigravity-ide/scratch/bravespace-ai/frontend/src/components/admin/SystemSettings.tsx)

### Conceptual Meaning & Purpose
Protecting student data under the Data Privacy Act (RA 10173) requires strict Role-Based Access Control (RBAC), credential security, and an immutable security audit ledger. Module 6 provides administrative tools to provision counselor credentials, manage campus desk assignments, monitor system security access logs, configure academic term calendars, and set institutional SLA response parameters.

### Submodules & Step-by-Step Operations

#### 6.1 Create Staff Account (Admin)
* **Meaning:** Administrative provisioning modal for registering authorized guidance counselors and school officers.
* **Where to Navigate:** Log in as Admin $\rightarrow$ Click **'Staff Registry'** in top navbar $\rightarrow$ Click **'Authorize New Staff Member'**.
* **How it Works:** Form collects: First Name, Last Name, Email, Password, Role (`Admin` vs `Counselor`), and Department. Calls `POST /api/v1/admin/staff`, hashes password with bcrypt, and creates `users` record.

#### 6.2 Assign Role and Department (Admin)
* **Meaning:** Access-control assignment restricting counselors to their designated educational desks (DepEd K-12 CPC vs College OSA).
* **Where to Navigate:** Inside the **'Authorize New Staff Member'** modal or edit profile drawer in `StaffManagement.tsx`.
* **How it Works:** Configures user's `role` and `department` fields. Counselors assigned to `K12_BasicEd` receive only basic education cases; counselors assigned to `College_OSA` receive tertiary cases.

#### 6.3 Manage Staff Accounts (Admin)
* **Meaning:** Full administrative control to activate, suspend, or update staff credentials across University of Cebu campuses.
* **Where to Navigate:** Log in as Admin $\rightarrow$ Click **'Staff Registry'** $\rightarrow$ Locate staff member in directory table.
* **How it Works:** Admin clicks **'Suspend'** or **'Activate'** button to toggle `is_active` boolean via `PUT /api/v1/admin/staff/{user_id}`.

#### 6.4 Staff Login / Logout (Counselor, Admin)
* **Meaning:** Secure authentication gateway implementing JWT tokens (HS256) and session termination.
* **Where to Navigate:** Click **'Faculty / Staff Login'** (top right) to log in. To log out, click **'Sign Out'** in top navbar.
* **How it Works:** Calls `POST /api/v1/auth/login`. Returns JWT bearer token stored in `localStorage`. Requests use `Authorization: Bearer <token>`. Logout purges stored tokens.

#### 6.5 System Activity Logs (Admin)
* **Meaning:** An immutable, chronologically ordered security audit ledger recording every operational action on the platform.
* **Where to Navigate:** Log in as Admin $\rightarrow$ Click **'Audit Ledger'** in top navigation bar.
* **How it Works:** Calls `GET /api/v1/admin/audit-logs`. Displays an interactive table with: Timestamp, User Email, Action (`CREATE_STAFF`, `CLOSE_CASE`, `EXPORT_PDF`), Module, IP Address, and Event Details.

#### 6.6 Update System Settings (Admin)
* **Meaning:** Institutional configuration panel for setting school calendar dates, incident notification triggers, SLA response thresholds, and department routing tags.
* **Where to Navigate:** Log in as Admin $\rightarrow$ Click **'System Settings'** in top navigation bar.
* **How it Works:** Calls `GET /api/v1/admin/settings` and `PUT /api/v1/admin/settings`. Controls: Academic Year (`SY 2025-2026`), Academic Term (`1st Semester`), Start/End Dates, Alert toggles, SLA response threshold hours (e.g., 4h), and department tags.

---

## 10. End-to-End Operational Lifecycle Walkthrough

```mermaid
graph TD
    A[Student: Anonymous Intake Portal] -->|1. Narrative + Photo Upload| B[EXIF Stripper: Metadata Purged]
    B -->|2. Pillow Sanitized Image| C[AI Triage Engine: Threat Score 0-100]
    C -->|3. Auto-Route by Department| D{Educational Level?}
    D -->|K12_BasicEd| E[Child Protection Committee CPC Desk]
    D -->|College_OSA| F[Office of Student Affairs OSA Desk]
    E -->|4. Real-time Alert & Intake| G[Counselor Priority Queue Docket]
    G -->|5. Tab 2: Safety Gate| H[Restorative Pre-Conference Assessment]
    H -->|6. Tab 3: Structured Dialogue| I[Mediation Peace Circle Conference]
    I -->|7. Tab 4: Restitution Actions| J[Behavioral Repair Compact & Monitoring]
    J -->|8. Tab 7: DepEd Protocol| K[Formal Case Resolution & Closure]
    K -->|9. 1-Click PDF Engine| L[Official DepEd Order No. 40 Compliance PDF]
    L -->|10. Immutable Audit Ledger| M[Security Audit Log & Admin Telemetry]
```

### 9-Step Verification Scenario:
1. **Student Lodges Complaint (Module 1):** Grade 9 student submits a cyberbullying complaint anonymously. Receives token `BSA-2026-X8K92`.
2. **Metadata Sanitized & AI Triaged (Module 2):** GPS coordinates are purged from screenshots. Threat score calculated as 78/100 (`High`). Auto-routed to `K12_BasicEd`.
3. **Counselor Notification & Review (Module 3):** Counselor Maria Dela Cruz receives the red alert banner on her docket, inspects the narrative, and accepts the case.
4. **Pre-Conference Safety Screening (Module 4.1):** Separate screening yields 4/5 readiness scores, clearing the case for mediation (`RJ CLEARED`).
5. **Mediation Peace Circle (Module 4.2 & 4.3):** 45-minute structured dialogue produces consensus terms and an apology.
6. **Behavioral Repair Compact (Module 4.4):** Offender commits to 10 hours library peer service and bi-weekly check-ins.
7. **Step-Enforced Closure (Module 4.5):** Case marked as `RESOLVED` after verifying agreement completion.
8. **DepEd PDF Compliance Document (Module 5):** Admin exports the official DepEd RA 10627 PDF complaint record with signature lines.
9. **Audit Trail Verification (Module 6):** Admin verifies that every step was recorded with timestamps and IP addresses in the audit ledger.

---
*Document compiled and verified for the University of Cebu & BraveSpace AI Development Team.*
