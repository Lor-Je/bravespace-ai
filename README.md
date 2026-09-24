# BraveSpace AI: An Anonymous Bullying Reporting and Restorative Justice Management System

**BraveSpace AI** is a production-grade, full-stack, mobile-responsive web application engineered to protect students, empower school guidance counselors, and align institutional compliance with the **Philippine Department of Education (DepEd) Child Protection Policy (DepEd Order No. 40, s. 2012)**, the **Anti-Bullying Act of 2013 (Republic Act No. 10627)**, the **Safe Spaces Act (RA 11313)**, and the **Data Privacy Act of 2012 (RA 10173)**.

---

## 🌟 Key Architecture & Features

### 1. 🛡️ 100% Anonymous Student Portal & EXIF Sanitizer
- **Zero-Data Footprint**: Students do not log in or register. No IP addresses, device identifiers, or tracking cookies are stored.
- **Cryptographic EXIF Metadata Stripper (Pillow/PIL)**: Immediately purges embedded GPS coordinates, camera make/model, serial numbers, and device timestamps from all uploaded image evidence (`.jpg`, `.png`, `.webp`) before storage.
- **Unique Alphanumeric Tracking Token**: Generates randomized 10-character tokens (e.g. `BSA-2026-X8K92`).
- **Public Status Tracker & 2-Way Encrypted Chat**: Students can check their case lifecycle progress (5-step Restorative Justice pipeline) and communicate directly with assigned counselors without revealing identity.
- **Emergency Crisis Hotlines**: DepEd Learner Rights Hotline (1373), Bantay Bata (163), National Center for Mental Health (1553), and PNP WCPC.

### 2. 🧠 Multimodal AI Triage & Routing Engine
- **NLP Sentiment & Threat Scoring**: Evaluates threat severity on a 0-100 index and assigns color-coded risk tiers (`Critical`, `High`, `Moderate`, `Low`).
- **DepEd RA 10627 Categorization**: Automatically tags incidents under legal classifications (*Physical Bullying*, *Verbal Bullying*, *Social/Relational Bullying*, *Cyberbullying*, *Gender-Based Harassment*).
- **Dual Department Auto-Routing**:
  - Basic Education (K-12) $\rightarrow$ Child Protection Committee (CPC) Guidance Office.
  - Tertiary / College $\rightarrow$ Office of Student Affairs (OSA) Disciplinary & Grievance Board.

### 3. 🕊️ Digital Restorative Justice (RJ) Workflow
- **Step 1: Pre-Conference Assessment**: Structured evaluation of victim emotional safety (1-5), offender accountability readiness (1-5), and power imbalance screening before any joint session.
- **Step 2: Joint Mediation Circle Manager**: Schedule confidential peace circles, record dialogue breakthroughs, and log mediation outcomes (`CONSENSUS_REACHED`, `PARTIAL_AGREEMENT`, `REFERRED_TO_DISCIPLINARY`).
- **Step 3: Behavioral Repair Agreement**: Track binding digital restitution agreements (written apologies, positive peer mentoring, community service) with follow-up monitoring dates and compliance status check-ins.
- **Step 4: Step-Enforced Case Closure Pipeline**: Prevents closing a case until Pre-Conference and Mediation milestones are verified.

### 4. 📄 Automated Compliance & Analytics Engine
- **DepEd RA 10627 Official PDF Generator (ReportLab)**: Generates DepEd-aligned incident compliance reports for K-12 cases with signature blocks for CPC Focal Persons and School Principals.
- **Higher Education OSA Grievance PDF Summary**: Formal Tertiary conduct summary reports.
- **Executive Analytics Dashboard**: Real-time graphs for monthly trends, bullying typology distribution, resolution response times (<4h SLA), and restorative success rates (94%+).

### 5. 👥 Administration & Audit Logging
- **Staff Account Management**: Administrator CRUD to manage counselors, assign departments, and toggle active/suspended status.
- **Audit Logging**: Immutable system-wide logging (`user_id`, `action`, `module`, `ip_address`, `timestamp`).
- **One-Click Persona Switcher**: Instant switching between Anonymous Student, K-12 Counselor, College OSA Counselor, and Administrator for frictionless evaluation.

---

## 🚀 Quickstart Guide

### Prerequisites
- Python 3.11+ / Python 3.13
- Node.js 18+ & npm

### 1. Start the Backend API Server
```bash
cd backend
py -3.13 -m pip install -r requirements.txt
py -3.13 run.py
```
*Backend runs on `http://127.0.0.1:8000` with interactive Swagger docs at `http://127.0.0.1:8000/docs`.*

### 2. Start the Frontend Application
```bash
cd frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173` with automated API proxy to backend.*

---

## 🔑 Pre-Seeded Demo Accounts

| Role | Name | Department | Email | Password |
| :--- | :--- | :--- | :--- | :--- |
| **School Admin** | Dr. Alicia Santos | System Admin | `admin@bravespace.edu` | `AdminPass123!` |
| **K-12 Counselor** | Maria Corazon Dela Cruz, RGC | DepEd K-12 CPC | `counselor.k12@bravespace.edu` | `CounselorPass123!` |
| **College Counselor** | Prof. Ronald Mendoza | College OSA | `counselor.osa@bravespace.edu` | `CounselorPass123!` |
| **Student** | Anonymous Reporter | Public Portal | *(No Login Required)* | *(Token-Based)* |

---

## 🎫 Sample Incident Tokens for Public Tracker
- `BSA-2026-X8K92` - Grade 9 Hallway Verbal & Relational Bullying *(Active in Restorative Monitoring)*
- `BSA-2026-R4M17` - Grade 10 Cyberbullying on Messenger GC *(In Pre-Conference Intake)*
- `BSA-2026-C9V33` - College OSA Extortion & Physical Threats *(Critical Triage Alert)*
- `BSA-2026-P2L88` - Gym Locker Area Incident *(Resolved with DepEd RA 10627 PDF Filed)*
