# BraveSpace AI: Comprehensive System Documentation & Architectural Guide

**An Anonymous Bullying Reporting and Restorative Justice Management System for University of Cebu**  
*Aligned with Philippine DepEd Order No. 40, s. 2012, Anti-Bullying Act (RA 10627), Safe Spaces Act (RA 11313), and Data Privacy Act (RA 10173).*

---

## 📑 Table of Contents
1. [Executive Summary & Purpose](#1-executive-summary--purpose)
2. [Philippine Legal & Policy Framework](#2-philippine-legal--policy-framework)
3. [System Architecture & Technology Stack](#3-system-architecture--technology-stack)
4. [User Portals & Operational Workflows](#4-user-portals--operational-workflows)
   - [A. Anonymous Student Sanctuary (Public Access)](#a-anonymous-student-sanctuary-public-access)
   - [B. Dedicated Staff & Counselor Authentication](#b-dedicated-staff--counselor-authentication)
   - [C. Guidance Counselor Restorative Justice Workspace](#c-guidance-counselor-restorative-justice-workspace)
   - [D. Executive Administration & Compliance Operations](#d-executive-administration--compliance-operations)
5. [The Digital Restorative Justice (RJ) Pipeline](#5-the-digital-restorative-justice-rj-pipeline)
6. [Multimodal AI Triage & EXIF Privacy Sanitization](#6-multimodal-ai-triage--exif-privacy-sanitization)
7. [Database Schema & Entity Relationship Overview](#7-database-schema--entity-relationship-overview)
8. [Backend REST API Specification](#8-backend-rest-api-specification)
9. [Installation, Configuration & Local Deployment](#9-installation-configuration--local-deployment)

---

## 1. Executive Summary & Purpose

**BraveSpace AI** is a full-stack, enterprise-grade civic and educational web application engineered specifically for the **University of Cebu (UC)** educational system across Cebu, Philippines.

### The Core Problem
Traditional school grievance procedures suffer from critical barriers to reporting:
- **Fear of Retaliation**: Victims and bystanders avoid reporting due to fear of social ostracism or physical retaliation.
- **Digital Footprint & Privacy Leaks**: Uploading screenshots often leaks device serial numbers, timestamps, and GPS metadata.
- **Punitive-Only Disciplinary Cycles**: Traditional suspension/expulsion models fail to address underlying behavioral roots, often aggravating trauma.
- **DepEd Regulatory Burden**: Child Protection Committees (CPC) struggle with manual documentation and annual reporting compliance under DepEd Order No. 40.

### The BraveSpace AI Solution
- **Zero-Data Footprint Intake**: Students report incidents with **zero registration, zero logins, zero IP logging, and zero device fingerprinting**.
- **Cryptographic EXIF Purging**: Automatic Pillow-based metadata sanitization that scrubs GPS coordinates, camera serials, and device headers from image evidence.
- **Multimodal AI Threat Triage**: Real-time natural language threat indexing (0–100 score), sentiment analysis, and automatic legal typology routing.
- **End-to-End Restorative Justice (RJ) Engine**: Digital transformation of the peace-building process (Pre-Conference Readiness $\rightarrow$ Facilitated Peace Circles $\rightarrow$ Behavioral Repair Compacts $\rightarrow$ Compliance Monitoring).
- **Automated Official DepEd PDF Generator**: 1-click generation of audit-ready incident registries aligned with DepEd Child Protection Committee formats.

---

## 2. Philippine Legal & Policy Framework

BraveSpace AI is natively aligned with the Philippine educational legal matrix:

| Philippine Law / Policy | Legal Mandate | BraveSpace AI Technical Implementation |
| :--- | :--- | :--- |
| **Anti-Bullying Act of 2013 (RA 10627)** | Mandates all basic education schools to adopt anti-bullying policies, report incidents to DepEd, and provide counseling. | Automatically classifies incidents under RA 10627 Sec. 2 (Verbal, Physical, Cyber, Social) and generates official CPC complaint records. |
| **DepEd Order No. 40, s. 2012 (Child Protection Policy)** | Establishes school Child Protection Committees (CPC), intake protocols, and restorative rehabilitation mechanisms. | Routes K-12 cases directly to designated CPC Guidance Counselors with structured pre-conference safety gates and repair agreements. |
| **Safe Spaces Act (RA 11313)** | Penalizes gender-based sexual harassment in educational institutions and online spaces; mandates higher education compliance. | Manages tertiary student conduct through the Office of Student Affairs (OSA) Grievance Desk with critical threat escalation. |
| **Data Privacy Act of 2012 (RA 10173)** | Protects student sensitive personal information from unauthorized disclosure. | Token-based anonymous reporting architecture (`BSA-YYYY-XXXXX`) ensuring zero student personal identifiers are stored in the database. |

---

## 3. System Architecture & Technology Stack

```mermaid
graph TD
    subgraph "Public Student Portal (Zero Login)"
        A1[Student Web Client] -->|Anonymous Intake & EXIF Upload| B1[Vite + React SPA]
        A1 -->|Token-Based Tracking & 2-Way Chat| B1
    end

    subgraph "Faculty & Admin Portal (JWT Auth)"
        A2[Guidance Counselor / Admin] -->|Institutional Login| B1
        B1 -->|Case Queue & RJ Workbench| A2
    end

    subgraph "Backend API Layer (FastAPI)"
        B1 -->|REST API Requests| C1[FastAPI Gateway]
        C1 -->|EXIF Metadata Stripping| C2[Pillow PIL Engine]
        C1 -->|NLP Sentiment & Threat Index| C3[AI Triage Service]
        C1 -->|Official Report Generation| C4[ReportLab PDF Engine]
        C1 -->|JWT / RBAC Validation| C5[Auth & Security Core]
    end

    subgraph "Database & Storage"
        C1 -->|SQLAlchemy ORM| D1[(SQLite / MySQL 8.0)]
        C2 -->|Sanitized WebP Files| D2[Encrypted Uploads Vault]
    end
```

### Technology Stack Details

- **Frontend Framework**: React 18 with TypeScript, bundled via Vite.
- **Styling Architecture**: Vanilla CSS + Tailwind CSS enterprise tokens (`pro-bg`, `pro-card`, `pro-surface`, `pro-border`), custom micro-animations, and high-contrast dark theme.
- **Icons & Data Visualization**: Lucide React + Recharts (responsive Line, Bar, and Donut charts).
- **Backend Framework**: Python 3.13 + FastAPI with Pydantic v2 schemas and asynchronous routing.
- **ORM & Database**: SQLAlchemy 2.0 with relational foreign keys and indices (`bravespace.db` SQLite / MySQL 8.0 production ready).
- **Image Processing & Privacy**: Python Pillow (PIL) for EXIF header deletion, metadata stripping, and lossless WebP re-encoding.
- **Document Generation**: ReportLab PDF library for DepEd Order No. 40 CPC incident complaints and compliance sheets.
- **Security & Authentication**: JWT (JSON Web Tokens) with HS256 algorithm and bcrypt password hashing.

---

## 4. User Portals & Operational Workflows

### A. Anonymous Student Sanctuary (Public Access)
*Accessible without any login or account creation.*

1. **4-Step Incident Reporting Wizard**:
   - **Step 1: Campus & Department**: Select from University of Cebu campuses (*Main, Banilad, LM, METC, Prieto*) and educational department (*DepEd K-12 Basic Education* vs. *College OSA*).
   - **Step 2: Bullying Typology**: Select legal category (*Verbal, Physical, Cyber, Social*), location on campus (*Classroom, Hallway, Cafeteria, Restroom, Gym, Online, Gate*), and frequency (*Once, A few times, Ongoing*).
   - **Step 3: Whistleblower Narrative**: Describe the event with a real-time character counter and guidance tips.
   - **Step 4: Supporting Evidence & Sanitization**: Upload screenshots/photos with automatic EXIF metadata purging.
   - **Token Generation**: Upon submission, the student receives a secure 10-character alphanumeric token (e.g. `BSA-2026-X8K92`).

2. **Public Case Status Tracker & Direct 2-Way Chat**:
   - Enter tracking token to inspect live case progress across the 5-step Restorative Justice milestone pipeline.
   - View assigned guidance counselor without exposing identity.
   - Send and receive confidential end-to-end token-encrypted replies directly with the counselor.

3. **Emergency Crisis Hotlines Directory**:
   - Instant 1-click copy for national Philippine emergency numbers (DepEd LRPC, NCMH 1553, PNP WCPC 911, Hopeline).

---

### B. Dedicated Staff & Counselor Authentication
*Accessible via the top-right "Staff & Counselor Login" button.*

- Official login portal for authorized University of Cebu guidance counselors and system administrators.
- Quick 1-click demo login tiles for testing:
  - **Maria Corazon Dela Cruz, RGC**: UC Main Campus (Child Protection Committee Desk).
  - **Prof. Ronald Mendoza**: UC Banilad & LM Campuses (Office of Student Affairs Desk).
  - **Dr. Alicia Santos**: University of Cebu System Administrator.
- Immediate redirect to designated role workspace with session persistence.

---

### C. Guidance Counselor Restorative Justice Workspace
*Protected portal for licensed Registered Guidance Counselors (RGC).*

1. **Case Priority Queue**:
   - Visual KPI counters: Total Incidents, Critical Threat alerts, Active RJ Cases, Closed Cases.
   - Search by token, keyword, campus, and typology.
   - Dynamic filters by Department (*K12_BasicEd* vs. *College_OSA*), Severity (*Critical, High, Moderate, Low*), and Status.

2. **Electronic Case Record (EMR) Drawer**:
   - **Tab 1: Incident & AI Triage**: Full narrative, AI threat score (0–100), sentiment analysis, legal classification, reasoning, and sanitized evidence gallery.
   - **Tab 2: Restorative Pre-Conference**: Safety assessment form with tactile 1–5 numerical scoring chips, power imbalance verification, and consent verification.
   - **Tab 3: Mediation Circle Manager**: Conference date/time scheduling, consensus outcome recording, dialogue observations, and restitution agreements.
   - **Tab 4: Behavioral Repair Agreement**: Formal compact tracking offender commitments, repair actions (e.g. library service, apology letters), monitoring frequency, and observation log.
   - **Tab 5: 2-Way Counselor Chat**: Direct messaging interface to communicate with the anonymous reporter.
   - **Tab 6: Counselor Case Notes Ledger**: Immutable audit log of counselor interactions, guardian meetings, and disciplinary actions.
   - **Tab 7: Closure Protocol**: DepEd-compliant formal resolution documentation and case closure.

---

### D. Executive Administration & Compliance Operations
*Protected portal for University of Cebu Principals, Deans, and System Administrators.*

1. **Institutional Safety & Telemetry Dashboard**:
   - Telemetry metric cards: Total Reports, Restorative Success Rate (%), Active Cases, SLA Response Times (< 4h target), Critical Threat Escort count.
   - Interactive Monthly Incident Volume vs. Restorative Case Resolution Line Chart.
   - Severity Tier Breakdown Donut Chart (Critical, High, Moderate, Low).
   - Bullying Typology Legal Distribution Bar Chart (Verbal, Physical, Cyber, Social).

2. **Official Compliance PDF Generator**:
   - Select reporting period (*SY 2025-2026 Quarters / Semesters*) and target University of Cebu campus.
   - 1-click generation of audit-ready DepEd Order No. 40 CPC incident complaints and OSA disciplinary summaries.
   - Download history archive.

3. **Staff & Access Management**:
   - Full CRUD management of counselor and admin accounts with assigned campus units and status toggle (Active vs. Suspended).

4. **Security & Privacy Audit Log Viewer**:
   - Immutable security ledger tracking user logins, agreement creations, case closures, and PDF exports with timestamps and IP addresses.

---

## 5. The Digital Restorative Justice (RJ) Pipeline

BraveSpace AI operationalizes the principles of Restorative Justice into a standardized, 3-step digital workflow:

```
[ Step 1: Pre-Conference ] ───► [ Step 2: Peace Circle ] ───► [ Step 3: Repair Compact ] ───► [ 14-Day Monitoring & Closure ]
```

1. **Pre-Conference Assessment (Safety Gate)**:
   - Evaluates **Victim Readiness (1–5)** and **Offender Accountability (1–5)**.
   - Verifies **Power Imbalance Safety**: Ensures no severe coercion, weapons, or systemic intimidation are present.
   - Verifies **Voluntary Consent**: Both parties and guardians agree to participate without duress.
   - *Result*: Only cases cleared by safety gates proceed to peace circles; high-risk cases escalate to formal disciplinary boards.

2. **Facilitated Peace Circle Conference**:
   - Scheduled mediation at the campus guidance office.
   - Guided dialogue focused on acknowledging harm, hearing the victim's impact narrative, and fostering mutual empathy.
   - Records consensus terms and mutual respect pacts.

3. **Behavioral Repair Agreement & Monitoring Compact**:
   - Formulates specific, measurable restitution actions (e.g. written apology, peer tutoring, campus community service).
   - Establishes monitoring check-in frequency (Weekly, Bi-weekly, Monthly).
   - Maintains an ongoing observation log until 100% compliance is fulfilled.

---

## 6. Multimodal AI Triage & EXIF Privacy Sanitization

### Multimodal AI Triage Engine
When an incident is reported, the AI Triage engine executes in real time:
- **Threat Scoring (0–100)**: Evaluates violence indicators, repeated harassment, and weapon keywords.
  - `Critical (80–100)`: Immediate security escort and priority alert.
  - `High (60–79)`: Expedited 24-hour CPC counselor intake.
  - `Moderate (35–59)`: Standard restorative justice pipeline.
  - `Low (0–34)`: Peer mediation / adviser counseling.
- **Distress Sentiment Analysis (-1.0 to +1.0)**: Measures emotional distress and trauma levels from narrative text.
- **Legal Typology Mapping**: Analyzes narrative context to automatically map incidents to RA 10627 clauses and recommend administrative actions.

### EXIF Privacy Sanitization Service
When images are uploaded as evidence:
1. Pillow (PIL) opens the raw image in memory.
2. Extracts image pixel data while **completely omitting EXIF, GPS, camera manufacturer, and timestamp metadata dictionaries**.
3. Re-encodes the sanitized image into an optimized WebP file in the encrypted uploads vault.
4. Generates a metadata audit receipt (e.g. *"Purged 5 metadata headers: GPS coordinates, iPhone Camera Model erased"*).

---

## 7. Database Schema & Entity Relationship Overview

The application utilizes 10 interconnected database models:

```
+------------------+       +-------------------+       +--------------------+
|     schools      |       |       users       |       |  incident_reports  |
+------------------+       +-------------------+       +--------------------+
| school_id (PK)   |<---+  | user_id (PK)      |<---+  | report_id (PK)     |<---+
| name             |    |  | school_id (FK)    |    |  | school_id (FK)     |    |
| code             |    |  | first_name        |    |  | anonymous_token    |    |
| address          |    |  | last_name         |    |  | title              |    |
+------------------+    |  | email             |    |  | description        |    |
                        |  | password_hash     |    |  | bullying_type      |    |
                        |  | role              |    |  | location           |    |
                        |  | department        |    |  | educational_level  |    |
                        |  | is_active         |    |  | status             |    |
                        |  +-------------------+    |  | created_at         |    |
                        |                           |  +--------------------+    |
                        +---------------------------+             |              |
                                                                  v              |
+----------------------+       +--------------------+   +-------------------+    |
|      ai_triage       |       |     evidences      |   |       cases       |    |
+----------------------+       +--------------------+   +-------------------+    |
| analysis_id (PK)     |       | evidence_id (PK)   |   | case_id (PK)      |    |
| report_id (FK)       |       | report_id (FK)     |   | report_id (FK)    |----+
| severity_level       |       | file_name          |   | assigned_counselor|<---+
| threat_score         |       | file_path          |   | case_status       |
| sentiment_score      |       | exif_stripped      |   | case_notes        |
| categorization       |       | metadata_summary   |   | closure_summary   |
+----------------------+       +--------------------+   +-------------------+
                                                                  |
              +---------------------------------------------------+
              |                           |                       |
              v                           v                       v
+--------------------------+  +------------------------+  +-------------------+
|    mediation_sessions    |  | behavioral_agreements  |  |   case_messages   |
+--------------------------+  +------------------------+  +-------------------+
| mediation_id (PK)        |  | agreement_id (PK)      |  | message_id (PK)   |
| case_id (FK)             |  | case_id (FK)           |  | report_id (FK)    |
| pre_conference_done      |  | title                  |  | sender_type       |
| victim_readiness         |  | offender_commitments   |  | sender_name       |
| offender_accountability  |  | repair_actions         |  | message_text      |
| power_imbalance_safe     |  | monitoring_frequency   |  | created_at        |
| session_outcome          |  | compliance_status      |  +-------------------+
| facilitator_notes        |  | last_check_in          |
| agreement_terms          |  | check_in_notes         |
+--------------------------+  +------------------------+
```

---

## 8. Backend REST API Specification

### Authentication & Profiles (`/api/v1/auth`)
- `POST /login` — Authenticate staff credentials, return JWT access token and user payload.
- `GET /me` — Retrieve profile of currently authenticated user.
- `GET /personas` — List available demonstration personas.

### Public Reports & Whistleblower Intake (`/api/v1/reports`)
- `GET /schools` — List configured University of Cebu campuses.
- `POST /` — Zero-data intake endpoint; triggers EXIF link, AI triage, and case generation.
- `GET /status/{token}` — Public case tracking endpoint with RJ timeline milestones.
- `POST /status/{token}/messages` — Send anonymous student reply message to assigned counselor.

### Image Evidence & Sanitization (`/api/v1/evidence`)
- `POST /upload` — Upload image file, purge EXIF metadata, and return sanitized evidence metadata.

### Case Management (`/api/v1/cases`)
- `GET /` — List incident cases with search and department/severity/status filtering.
- `GET /{case_id}` — Retrieve full electronic case record (EMR), triage analysis, evidence gallery, RJ records, and chat stream.
- `PUT /{case_id}/status` — Update case status, append counselor notes, or record closure summary.
- `PUT /{case_id}/assign` — Assign or reassign case to specific guidance counselor.
- `POST /{case_id}/messages` — Send counselor message to the anonymous student.

### Restorative Justice Operations (`/api/v1/restorative`)
- `POST /cases/{case_id}/pre-conference` — Record RJ Step 1 readiness and safety evaluation.
- `POST /cases/{case_id}/mediation` — Record RJ Step 2 peace conference schedule and consensus outcome.
- `POST /cases/{case_id}/agreement` — Record RJ Step 3 behavioral repair compact and monitoring schedule.
- `PUT /agreements/{agreement_id}/check-in` — Log counselor monitoring observation and update compliance status.
- `POST /cases/{case_id}/close` — Formally close case with DepEd resolution summary.

### Executive Compliance & Administration (`/api/v1/compliance`, `/api/v1/admin`)
- `GET /compliance/analytics` — Return aggregate telemetry metrics, chart datasets, and SLA counters.
- `POST /compliance/generate-pdf` — Generate official DepEd RA 10627 PDF incident complaint document.
- `GET /compliance/history` — List previously generated compliance PDF documents.
- `GET /admin/staff` — List authorized staff and counselor registry.
- `POST /admin/staff` — Provision new counselor or administrator account.
- `PUT /admin/staff/{user_id}` — Update staff status (Active vs. Suspended) or role.
- `GET /admin/audit-logs` — Query immutable system security and privacy audit log ledger.

---

## 9. Installation, Configuration & Local Deployment

### Prerequisites
- **Python**: 3.11+ (Python 3.13 tested)
- **Node.js**: 18+ (Node 24+ & NPM 11+ tested)

### 1. Backend Setup & Startup
```powershell
# Navigate to backend directory
cd C:\Users\auron\.gemini\antigravity-ide\scratch\bravespace-ai\backend

# Install dependencies (FastAPI, Uvicorn, SQLAlchemy, Pillow, ReportLab, PyJWT, Passlib)
py.exe -3.13 -m pip install fastapi uvicorn sqlalchemy pillow reportlab pyjwt passlib bcrypt pydantic

# Seed database with University of Cebu campuses and sample incidents
py.exe -3.13 -c "from app.database.seed_data import seed_database; seed_database(force_reseed=True)"

# Start backend server on port 8000
py.exe -3.13 -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
*API Documentation will be live at `http://127.0.0.1:8000/docs`.*

### 2. Frontend Setup & Startup
```powershell
# Navigate to frontend directory
cd C:\Users\auron\.gemini\antigravity-ide\scratch\bravespace-ai\frontend

# Install dependencies
npm.cmd install

# Start Vite development server
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```
*Web Application will be accessible at `http://127.0.0.1:5173`.*

### 3. Default Seed Credentials for University of Cebu

| User Role | Full Name | Institutional Email | Default Password | Assigned Desk |
| :--- | :--- | :--- | :--- | :--- |
| **System Admin** | Dr. Alicia Santos | `admin@bravespace.edu` | `AdminPass123!` | University of Cebu System Admin |
| **K-12 Counselor** | Maria Corazon Dela Cruz, RGC | `counselor.k12@bravespace.edu` | `CounselorPass123!` | UC Main (DepEd K-12 CPC) |
| **College Counselor**| Prof. Ronald Mendoza | `counselor.osa@bravespace.edu` | `CounselorPass123!` | UC Banilad & LM (College OSA) |
| **Student** | Anonymous Whistleblower | *No login required* | *Token-based* | Public Intake Portal |

---

*Document compiled for University of Cebu & BraveSpace AI platform development team.*
