import os
import sys
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        if self._pageNumber > 1:
            # Header
            self.setFont("Helvetica-Bold", 8)
            self.setFillColor(colors.HexColor("#0F172A"))
            self.drawString(40, 11 * inch - 26, "BRAVESPACE AI")
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(110, 11 * inch - 26, "— Complete Platform Architecture & Operational Manual")
            self.drawRightString(8.5 * inch - 40, 11 * inch - 26, "DepEd RA 10627 & Order No. 40, s. 2012")
            
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.75)
            self.line(40, 11 * inch - 30, 8.5 * inch - 40, 11 * inch - 30)

            # Footer
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.75)
            self.line(40, 34, 8.5 * inch - 40, 34)
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(40, 22, "University of Cebu System • Guidance & Child Protection Committee • Confidential Reference")
            self.drawRightString(8.5 * inch - 40, 22, f"Page {self._pageNumber} of {page_count}")
        self.restoreState()

def build_pdf(filename: str):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=40,
        rightMargin=40,
        topMargin=42,
        bottomMargin=46
    )

    styles = getSampleStyleSheet()

    # Brand Colors
    c_primary = colors.HexColor("#0F172A")    # Slate 900
    c_secondary = colors.HexColor("#1E3A8A")  # Blue 900
    c_accent = colors.HexColor("#0284C7")     # Sky 600
    c_emerald = colors.HexColor("#059669")    # Emerald 600
    c_body = colors.HexColor("#334155")       # Slate 700
    c_muted = colors.HexColor("#64748B")      # Slate 500
    c_card = colors.HexColor("#F8FAFC")       # Slate 50
    c_border = colors.HexColor("#CBD5E1")     # Slate 300

    # Typography Styles
    cover_title = ParagraphStyle(
        'CoverTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=22,
        leading=26,
        textColor=c_primary
    )

    cover_sub = ParagraphStyle(
        'CoverSub',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=15,
        textColor=c_accent
    )

    h1 = ParagraphStyle(
        'H1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=17,
        textColor=c_secondary,
        spaceBefore=12,
        spaceAfter=5,
        keepWithNext=True
    )

    h2 = ParagraphStyle(
        'H2',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=c_primary,
        spaceBefore=8,
        spaceAfter=3,
        keepWithNext=True
    )

    body = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=c_body,
        spaceAfter=4
    )

    body_bold = ParagraphStyle(
        'BodyBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=12,
        textColor=c_primary,
        spaceAfter=4
    )

    bullet = ParagraphStyle(
        'Bullet',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11.5,
        textColor=c_body,
        leftIndent=12,
        firstLineIndent=-8,
        spaceAfter=2.5
    )

    callout_text = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8,
        leading=11.5,
        textColor=c_secondary
    )

    th_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9.5,
        textColor=colors.white
    )

    td_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=9.5,
        textColor=c_body
    )

    td_bold = ParagraphStyle(
        'TableCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9.5,
        textColor=c_primary
    )

    story = []

    # ==================== HEADER BANNER ====================
    banner_data = [
        [
            Paragraph("<b>REPUBLIC OF THE PHILIPPINES • DEPARTMENT OF EDUCATION COMPLIANT</b><br/>"
                      "<b>UNIVERSITY OF CEBU SYSTEM — GUIDANCE & CHILD PROTECTION NETWORK</b>",
                      ParagraphStyle('BannerH', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=8, leading=10, textColor=colors.HexColor("#0369A1"))),
            Paragraph("<b>SYSTEM REFERENCE & OPERATIONAL MANUAL</b><br/>VERSION 2.4 • COMPREHENSIVE EDITION",
                      ParagraphStyle('BannerR', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=8, leading=10, alignment=2, textColor=c_muted))
        ]
    ]
    t_banner = Table(banner_data, colWidths=[330, 202])
    t_banner.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F0F9FF")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#BAE6FD")),
        ('PADDING', (0,0), (-1,-1), 7),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(t_banner)
    story.append(Spacer(1, 10))

    story.append(Paragraph("BraveSpace AI: Complete Platform Guide", cover_title))
    story.append(Spacer(1, 3))
    story.append(Paragraph("Anonymous Bullying Reporting, Multimodal AI Triage, & Digital Restorative Justice Management", cover_sub))
    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="100%", thickness=1.5, color=c_secondary, spaceAfter=8))

    # Executive Summary Box
    exec_text = (
        "<b>Executive Summary & Platform Scope:</b> BraveSpace AI is a full-stack, enterprise-grade educational and child protection web "
        "application developed specifically for the University of Cebu (UC) educational system (UC Main, UC Banilad, UC LM, UC METC, UC Prieto). "
        "Engineered with a <b>Zero-Data Footprint</b>, the platform empowers students, victims, and witnesses to report bullying, cyber harassment, "
        "and physical aggression with zero registration, zero accounts, zero IP logging, and zero device fingerprinting. Uploaded photographic "
        "evidence is dynamically purged of GPS coordinates and camera serial numbers via Python Pillow in memory. Reports undergo real-time "
        "multimodal Natural Language threat indexing (0–100 score) and automated routing between K-12 Child Protection Committees (CPC) and "
        "College Offices of Student Affairs (OSA). Furthermore, it provides an end-to-end <b>4-stage Digital Restorative Justice (RJ) pipeline</b> "
        "featuring safety pre-conferences, peace circles, behavioral repair compacts, and 1-click official DepEd compliance PDF generation."
    )
    t_exec = Table([[Paragraph(exec_text, callout_text)]], colWidths=[532])
    t_exec.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
        ('BOX', (0,0), (-1,-1), 1, c_border),
        ('PADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_exec)
    story.append(Spacer(1, 10))

    # ==================== SECTION 1: LEGAL MATRIX ====================
    story.append(Paragraph("1. Philippine Statutory & Regulatory Compliance Matrix", h1))
    story.append(Paragraph(
        "Every workflow and data entity in BraveSpace AI maps directly to statutory mandates under Philippine educational law:",
        body
    ))

    legal_table_data = [
        [
            Paragraph("Philippine Statute / Policy", th_style),
            Paragraph("Mandate & Institutional Scope", th_style),
            Paragraph("BraveSpace AI System Implementation", th_style)
        ],
        [
            Paragraph("<b>Anti-Bullying Act of 2013<br/>(RA 10627)</b>", td_bold),
            Paragraph("Requires all basic education schools to adopt anti-bullying policies, maintain incident registries, and conduct rehabilitation.", td_style),
            Paragraph("Automated categorization under RA 10627 Sec. 2 (Verbal, Physical, Cyber, Social) and 1-click official DepEd complaint PDF filing.", td_style)
        ],
        [
            Paragraph("<b>DepEd Order No. 40, s. 2012<br/>(Child Protection Policy)</b>", td_bold),
            Paragraph("Institutionalizes school Child Protection Committees (CPC), protective intake, and non-punitive restorative interventions.", td_style),
            Paragraph("Direct auto-routing to K-12 CPC Registered Guidance Counselors (RGC) with structured Pre-Conference readiness gates and repair compacts.", td_style)
        ],
        [
            Paragraph("<b>Safe Spaces Act<br/>(RA 11313)</b>", td_bold),
            Paragraph("Penalizes gender-based sexual harassment in educational institutions and online; governs Tertiary / College conduct.", td_style),
            Paragraph("Routes College cases to Office of Student Affairs (OSA) Disciplinary Desks with Critical alert escalation for sexual misconduct keywords.", td_style)
        ],
        [
            Paragraph("<b>Data Privacy Act of 2012<br/>(RA 10173)</b>", td_bold),
            Paragraph("Protects student sensitive personal information and maintains strict confidentiality during investigative proceedings.", td_style),
            Paragraph("Zero-Data intake architecture: no student accounts, no IP recording, cryptographic EXIF metadata purging, and tokenized tracking.", td_style)
        ],
    ]
    t_legal = Table(legal_table_data, colWidths=[120, 180, 232])
    t_legal.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_secondary),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, c_card]),
        ('PADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(t_legal)
    story.append(Spacer(1, 10))

    # ==================== SECTION 2: SYSTEM ARCHITECTURE ====================
    story.append(Paragraph("2. System Architecture & Complete Technology Stack", h1))
    story.append(Paragraph(
        "BraveSpace AI utilizes a high-performance decoupled architecture designed for absolute security, low latency, and mobile responsiveness:",
        body
    ))

    arch_bullets = [
        "<b>Frontend Single Page Application (SPA):</b> Built with React 18, TypeScript, and Vite. Implements a responsive, glassmorphic design system using Tailwind CSS design tokens (<code>pro-bg</code>, <code>pro-card</code>, <code>pro-surface</code>, <code>pro-border</code>), Lucide React iconography, and Recharts visualization engines.",
        "<b>Backend REST API Layer:</b> Built with Python 3.13 and FastAPI. Implements Pydantic v2 data validation models, asynchronous request routing, dependency-injected database sessions, and centralized error handling.",
        "<b>Relational Database (ORM):</b> SQLAlchemy 2.0 managing 10 relational entities with strict foreign-key integrity, transactional consistency, and SQLite/MySQL 8.0 support.",
        "<b>Cryptographic Image Sanitizer:</b> Python Pillow (PIL) pipeline executing in-memory byte sanitization to strip EXIF, TIFF, GPS coordinates, and camera serials before re-encoding to lossless WebP.",
        "<b>Compliance PDF Generation Engine:</b> ReportLab Platypus engine programmatically rendering official DepEd Order No. 40 complaint records and OSA grievance dossiers with formal signature blocks.",
        "<b>Authentication & RBAC:</b> JSON Web Tokens (JWT) signed with HS256 algorithm and bcrypt password encryption for faculty, counselor, and administrator role validation."
    ]
    for b in arch_bullets:
        story.append(Paragraph(f"• {b}", bullet))
    story.append(Spacer(1, 10))

    # ==================== SECTION 3: STUDENT SANCTUARY ====================
    story.append(Paragraph("3. Public Student Sanctuary & Whistleblower Operations", h1))
    story.append(Paragraph(
        "The public sanctuary is accessible immediately by any web client without logging in, creating an account, or providing credentials.",
        body
    ))

    story.append(Paragraph("A. The 4-Step Incident Reporting Wizard", h2))
    wizard_steps = [
        "<b>Step 1 — Campus & Education Level:</b> Reporter selects their University of Cebu campus (Main, Banilad, LM, METC, Prieto) and branch (DepEd K-12 Basic Education vs. College OSA). This choice determines the legal framework applied and the department assigned.",
        "<b>Step 2 — Bullying Typology, Location & Frequency:</b> Selects from 5 statutory typologies (Verbal, Physical, Cyber, Social/Relational, Gender-Based Harassment), location (Classroom, Hallway, Cafeteria, Restroom, Gym, Online/Messenger, School Gate), and occurrence frequency (Once, A few times, Ongoing).",
        "<b>Step 3 — Narrative Whistleblower Statement:</b> Free-form, comprehensive description area with dynamic character counting, helpful prompt chips ('What happened?', 'Who was involved?', 'Has this happened before?'), and reminders to preserve anonymity.",
        "<b>Step 4 — Evidence Attachment & EXIF Purge:</b> Drag-and-drop file upload for screenshots or photos. Uploaded images are immediately sanitized in memory to erase identifying metadata.",
        "<b>Alphanumeric Token Generation:</b> On submission, the backend generates an irreversible 10-character token (e.g., <code>BSA-2026-X8K92</code>). This token is the student's ONLY access key to follow up."
    ]
    for s in wizard_steps:
        story.append(Paragraph(f"• {s}", bullet))

    story.append(Spacer(1, 4))
    story.append(Paragraph("B. Public Incident Tracker & Confidential 2-Way Chat", h2))
    tracker_bullets = [
        "<b>5-Stage Visual Progress Bar:</b> Visually charts the report through Report Submitted → Intake & Triage → Pre-Conference Assessment → Mediation Circle → Restorative Agreement.",
        "<b>Assigned Counselor Visibility:</b> Displays the assigned Registered Guidance Counselor (RGC) name and office location without exposing reporter data.",
        "<b>2-Way Token-Encrypted Chat:</b> Students communicate directly with their assigned counselor in real time. Counselors can request clarification, offer emotional validation, and schedule pre-conferences while student anonymity remains 100% intact."
    ]
    for tb in tracker_bullets:
        story.append(Paragraph(f"• {tb}", bullet))

    story.append(Spacer(1, 4))
    story.append(Paragraph("C. National Philippine Emergency Crisis Directory", h2))
    story.append(Paragraph(
        "Provides 1-click telephone and mobile dial buttons for official Philippine emergency hotlines: DepEd Learner Rights & Protection Hotline (1373), "
        "Bantay Bata Child Helpline (163), National Center for Mental Health Crisis Hotline (1553 / 0917-899-8727), PNP Women and Children Protection Center (911), "
        "and Hopeline Philippines (0917-558-4673).",
        body
    ))
    story.append(Spacer(1, 10))

    # Page Break for clean layout
    story.append(PageBreak())

    # ==================== SECTION 4: AI TRIAGE & EXIF ====================
    story.append(Paragraph("4. Multimodal AI Threat Triage & EXIF Privacy Sanitizer", h1))
    story.append(Paragraph(
        "Two automated micro-services process all incident data before guidance counselors review cases:",
        body
    ))

    story.append(Paragraph("A. Cryptographic EXIF Metadata Purging (Pillow PIL Engine)", h2))
    story.append(Paragraph(
        "Photos taken with modern smartphones store embedded Exchangeable Image File Format (EXIF) metadata containing exact GPS home coordinates, "
        "camera model names, serial numbers, and exposure timestamps. BraveSpace AI implements an automated memory scrubber:",
        body
    ))
    exif_bullets = [
        "1. Image bytes are received in FastAPI memory streams without touching local storage.",
        "2. Python Pillow (PIL) parses pixel raster data while strictly discarding all EXIF and TIFF header tags.",
        "3. The sanitized image is re-encoded into optimized WebP format and saved to an encrypted uploads vault with a randomized UUID filename.",
        "4. Generates an immutable metadata audit receipt (e.g., <i>'Purged 5 metadata headers: GPS coordinates, iPhone Camera Model erased'</i>)."
    ]
    for eb in exif_bullets:
        story.append(Paragraph(f"• {eb}", bullet))

    story.append(Spacer(1, 6))
    story.append(Paragraph("B. Multimodal Natural Language Threat Indexing (0–100 Score)", h2))
    story.append(Paragraph(
        "The AI Triage engine parses narrative descriptions against curated bilingual (English & Filipino/Tagalog/Cebuano) threat dictionaries:",
        body
    ))

    triage_table = [
        [
            Paragraph("Severity Tier", th_style),
            Paragraph("Score Range", th_style),
            Paragraph("Lexicon Keywords (English & Filipino)", th_style),
            Paragraph("Automated Action & Routing", th_style)
        ],
        [
            Paragraph("<font color='#DC2626'><b>Critical</b></font>", td_bold),
            Paragraph("80 – 100", td_style),
            Paragraph("<i>kill, die, suicide, stab, gun, knife, punch, hospital, extort, blackmail, nude, leaked, rape, papatayin, saksakin, baril, suntukin, bugbog</i>", td_style),
            Paragraph("Immediate red banner alert, campus security coordination, immediate CPC Chairperson escalation.", td_style)
        ],
        [
            Paragraph("<font color='#EA580C'><b>High</b></font>", td_bold),
            Paragraph("60 – 79", td_style),
            Paragraph("<i>beat, fight, hit, gang, group chat, doxx, stalk, steal, burn, sabotage, banta, away, sinuntok, tinulak, ninakaw, pinagkaisahan, binugbog</i>", td_style),
            Paragraph("Mandatory 24-hour CPC intake, immediate counselor assignment, parent notification protocol.", td_style)
        ],
        [
            Paragraph("<font color='#D97706'><b>Moderate</b></font>", td_bold),
            Paragraph("40 – 59", td_style),
            Paragraph("<i>insult, ugly, stupid, idiot, loser, mock, tease, rumor, exclude, tanga, bobo, pangit, chismis, tsismis, pinagtatawanan, iniwan, epal, insecure</i>", td_style),
            Paragraph("Standard intake into the 4-stage Digital Restorative Justice (RJ) pipeline.", td_style)
        ],
        [
            Paragraph("<font color='#16A34A'><b>Low</b></font>", td_bold),
            Paragraph("0 – 39", td_style),
            Paragraph("Isolated non-chronic interpersonal disputes, minor teasing, or misunderstandings.", td_style),
            Paragraph("Homeroom adviser consultation and peer mediation.", td_style)
        ]
    ]
    t_triage = Table(triage_table, colWidths=[60, 55, 215, 202])
    t_triage.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_secondary),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, c_card]),
        ('PADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(t_triage)
    story.append(Spacer(1, 10))

    # ==================== SECTION 5: RESTORATIVE JUSTICE PIPELINE ====================
    story.append(Paragraph("5. The Digital Restorative Justice (RJ) Operational Pipeline", h1))
    story.append(Paragraph(
        "BraveSpace AI rejects purely punitive models (out-of-school suspensions) which empirical research shows aggravate student trauma and recidivism. "
        "Instead, the platform enforces a 4-stage peace-building process:",
        body
    ))

    rj_stages = [
        "<b>Stage 1 — Pre-Conference Assessment (Safety Gate):</b> Before bringing parties together, the Registered Guidance Counselor holds private, separate sessions. The counselor records numerical chips (1 to 5) for <i>Victim Safety Readiness</i> and <i>Offender Accountability Readiness</i>. A mandatory checklist screens for <b>Power Imbalance Safety</b> (ensuring absence of weapons, severe coercion, or systemic extortion). Cases failing safety gates are immediately diverted to formal administrative disciplinary boards.",
        "<b>Stage 2 — Joint Mediation Peace Circles:</b> Facilitated peace circle conducted in the campus guidance office. The counselor schedules the date/time, logs participant consent, and records dialogue breakthroughs. Outome is formally classified as <code>CONSENSUS_REACHED</code>, <code>PARTIAL_AGREEMENT</code>, or <code>REFERRED_TO_DISCIPLINARY</code>.",
        "<b>Stage 3 — Behavioral Repair Agreement (Restitution Compact):</b> The offender commits to tangible repair actions (e.g., written apology letter, peer tutoring, anti-bullying awareness mentoring, campus library community service). The compact establishes monitoring check-in frequencies (Weekly, Bi-weekly, Monthly) and maintains an observation log until 100% compliance is verified.",
        "<b>Stage 4 — Step-Enforced Case Closure:</b> The system locks case closure until Pre-Conference and Mediation milestones have been fulfilled, ensuring comprehensive documentation before generating official DepEd resolution filings."
    ]
    for r in rj_stages:
        story.append(Paragraph(f"• {r}", bullet))
    story.append(Spacer(1, 10))

    # ==================== SECTION 6: COUNSELOR & ADMIN WORKSPACES ====================
    story.append(Paragraph("6. Faculty & Administrator Operational Workspaces", h1))
    story.append(Paragraph(
        "Authorized faculty authenticate through institutional credentials or one-click demo personas, unlocking tailored workspaces:",
        body
    ))

    story.append(Paragraph("A. Registered Guidance Counselor (RGC) Workspace", h2))
    counselor_items = [
        "<b>Case Priority Queue:</b> Live KPI metric counters (Total Incidents, Critical Threats, Active Restorative Cases, Closed Cases). Dynamic filtering by Department (K-12 CPC vs. College OSA), Severity Tier (Critical, High, Moderate, Low), and Status.",
        "<b>Electronic Case Record (EMR) Drawer:</b> Multi-tab clinical dossier featuring: Tab 1 (Incident Narrative & AI Triage reasoning), Tab 2 (Pre-Conference Safety Form), Tab 3 (Mediation Circle Manager), Tab 4 (Behavioral Repair Compact Tracker), Tab 5 (2-Way Anonymous Student Chat), Tab 6 (Case Notes Ledger), and Tab 7 (Formal Closure Protocol)."
    ]
    for ci in counselor_items:
        story.append(Paragraph(f"• {ci}", bullet))

    story.append(Spacer(1, 4))
    story.append(Paragraph("B. Executive Administration & Compliance Workspace", h2))
    admin_items = [
        "<b>Institutional Safety Telemetry Dashboard:</b> Executive analytics powered by Recharts, tracking Monthly Incident Velocity vs. Restorative Resolution rates, Severity Tier distributions, Bullying Typologies, and SLA Turnaround Times (< 4h average response target).",
        "<b>Official DepEd RA 10627 PDF Generator:</b> 1-click generation of official DepEd Order No. 40 incident complaint forms complete with Republic of the Philippines headers, case details, restorative findings, and signature blocks for CPC Focal Persons and Principals.",
        "<b>Staff Account Management:</b> Full CRUD interface to provision counselor accounts, assign campus departments, and toggle active/suspended statuses.",
        "<b>Immutable Audit Log Viewer:</b> Complete forensic security ledger tracking all user logins, status modifications, case notes, repair pact creations, and PDF exports with timestamps and IP addresses."
    ]
    for ai in admin_items:
        story.append(Paragraph(f"• {ai}", bullet))
    story.append(Spacer(1, 10))

    # Page Break for clean layout
    story.append(PageBreak())

    # ==================== SECTION 7: DATABASE SCHEMA & REST API ====================
    story.append(Paragraph("7. Database Schema & REST API Endpoints Catalog", h1))
    story.append(Paragraph(
        "The relational database schema is structured around 10 primary entities supporting strict referential integrity:",
        body
    ))

    schema_data = [
        [
            Paragraph("Entity Table", th_style),
            Paragraph("Primary Key & Relationships", th_style),
            Paragraph("Key Attribute Fields", th_style),
            Paragraph("Functional Role in System", th_style)
        ],
        [
            Paragraph("<code>schools</code>", td_bold),
            Paragraph("<code>school_id</code> (PK)", td_style),
            Paragraph("<code>name, code, address, campuses</code>", td_style),
            Paragraph("Campus directory (UC Main, Banilad, LM, METC, Prieto).", td_style)
        ],
        [
            Paragraph("<code>users</code>", td_bold),
            Paragraph("<code>user_id</code> (PK)<br/><code>school_id</code> (FK)", td_style),
            Paragraph("<code>email, password_hash, role, department, is_active</code>", td_style),
            Paragraph("Staff authentication and RBAC permissions.", td_style)
        ],
        [
            Paragraph("<code>incident_reports</code>", td_bold),
            Paragraph("<code>report_id</code> (PK)<br/><code>school_id</code> (FK)", td_style),
            Paragraph("<code>anonymous_token, title, description, bullying_type, location, frequency</code>", td_style),
            Paragraph("Core whistleblowing reports submitted by students.", td_style)
        ],
        [
            Paragraph("<code>ai_triage</code>", td_bold),
            Paragraph("<code>analysis_id</code> (PK)<br/><code>report_id</code> (FK)", td_style),
            Paragraph("<code>threat_score, severity_level, sentiment_score, categorization, reasoning</code>", td_style),
            Paragraph("Stores automated AI threat assessment and legal classification.", td_style)
        ],
        [
            Paragraph("<code>evidences</code>", td_bold),
            Paragraph("<code>evidence_id</code> (PK)<br/><code>report_id</code> (FK)", td_style),
            Paragraph("<code>file_name, file_path, exif_stripped, metadata_summary</code>", td_style),
            Paragraph("Sanitized photo evidence and EXIF audit receipts.", td_style)
        ],
        [
            Paragraph("<code>cases</code>", td_bold),
            Paragraph("<code>case_id</code> (PK)<br/><code>report_id</code> (FK)", td_style),
            Paragraph("<code>assigned_counselor, case_status, current_stage, closure_summary</code>", td_style),
            Paragraph("Manages overall lifecycle and assignment of restorative cases.", td_style)
        ],
        [
            Paragraph("<code>mediation_sessions</code>", td_bold),
            Paragraph("<code>mediation_id</code> (PK)<br/><code>case_id</code> (FK)", td_style),
            Paragraph("<code>pre_conference_done, victim_readiness, offender_readiness, outcome</code>", td_style),
            Paragraph("Logs RJ Stage 1 Pre-Conference and Stage 2 Peace Circles.", td_style)
        ],
        [
            Paragraph("<code>behavioral_agreements</code>", td_bold),
            Paragraph("<code>agreement_id</code> (PK)<br/><code>case_id</code> (FK)", td_style),
            Paragraph("<code>title, commitments, repair_actions, monitoring_frequency, compliance_status</code>", td_style),
            Paragraph("Tracks RJ Stage 3 restitution compacts and monitoring.", td_style)
        ],
        [
            Paragraph("<code>case_messages</code>", td_bold),
            Paragraph("<code>message_id</code> (PK)<br/><code>report_id</code> (FK)", td_style),
            Paragraph("<code>sender_type, message_text, created_at</code>", td_style),
            Paragraph("Stores confidential 2-way counselor-student communications.", td_style)
        ],
        [
            Paragraph("<code>audit_logs</code>", td_bold),
            Paragraph("<code>log_id</code> (PK)<br/><code>user_id</code> (FK)", td_style),
            Paragraph("<code>action, module, details, ip_address, timestamp</code>", td_style),
            Paragraph("Immutable forensic audit ledger of all system actions.", td_style)
        ]
    ]
    t_schema = Table(schema_data, colWidths=[90, 100, 172, 170])
    t_schema.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_secondary),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, c_card]),
        ('PADDING', (0,0), (-1,-1), 4.5),
    ]))
    story.append(t_schema)
    story.append(Spacer(1, 10))

    story.append(Paragraph("B. Comprehensive REST API Endpoints Catalog", h2))
    api_items = [
        "<b>Authentication (<code>/api/v1/auth</code>):</b> <code>POST /login</code> (Staff login & JWT issuance), <code>GET /me</code> (Current user profile), <code>GET /personas</code> (List pre-seeded demo personas).",
        "<b>Public Reports (<code>/api/v1/reports</code>):</b> <code>GET /schools</code> (Campus list), <code>POST /</code> (Zero-data intake & triage trigger), <code>GET /status/{token}</code> (Public status check), <code>POST /status/{token}/messages</code> (Student reply).",
        "<b>Evidence Sanitizer (<code>/api/v1/evidence</code>):</b> <code>POST /upload</code> (Multipart upload, EXIF purge, WebP conversion).",
        "<b>Counselor Case Desk (<code>/api/v1/cases</code>):</b> <code>GET /</code> (Case queue & filters), <code>GET /{case_id}</code> (Full EMR dossier), <code>PUT /{case_id}/status</code> (Status update), <code>PUT /{case_id}/assign</code> (Counselor assign), <code>POST /{case_id}/messages</code> (Counselor message to student).",
        "<b>Restorative Justice (<code>/api/v1/restorative</code>):</b> <code>POST /cases/{case_id}/pre-conference</code> (Record Stage 1), <code>POST /cases/{case_id}/mediation</code> (Record Stage 2), <code>POST /cases/{case_id}/agreement</code> (Record Stage 3 compact), <code>PUT /agreements/{id}/check-in</code> (Log monitoring check-in), <code>POST /cases/{case_id}/close</code> (Formally close case).",
        "<b>Compliance & Admin (<code>/api/v1/compliance</code> & <code>/api/v1/admin</code>):</b> <code>GET /compliance/analytics</code> (Telemetry metrics), <code>POST /compliance/generate-pdf</code> (DepEd PDF export), <code>GET /admin/staff</code> (Staff CRUD), <code>GET /admin/audit-logs</code> (Forensic security audit logs)."
    ]
    for api_e in api_items:
        story.append(Paragraph(f"• {api_e}", bullet))
    story.append(Spacer(1, 10))

    # ==================== SECTION 8: DEMO & EVALUATION ====================
    story.append(Paragraph("8. Evaluation Guide, Pre-Seeded Personas & Sample Tokens", h1))
    story.append(Paragraph(
        "The local environment includes ready-to-test seed data representing every role and restorative phase:",
        body
    ))

    demo_creds = [
        [
            Paragraph("Evaluation Persona", th_style),
            Paragraph("Full Name & Title", th_style),
            Paragraph("Campus & Assigned Desk", th_style),
            Paragraph("Default Login Credentials", th_style)
        ],
        [
            Paragraph("<b>School Admin</b>", td_bold),
            Paragraph("Dr. Alicia Santos", td_style),
            Paragraph("University of Cebu System Admin", td_style),
            Paragraph("<code>admin@bravespace.edu</code><br/><code>AdminPass123!</code>", td_style)
        ],
        [
            Paragraph("<b>K-12 Counselor</b>", td_bold),
            Paragraph("Maria Corazon Dela Cruz, RGC", td_style),
            Paragraph("UC Main (DepEd K-12 CPC Desk)", td_style),
            Paragraph("<code>counselor.k12@bravespace.edu</code><br/><code>CounselorPass123!</code>", td_style)
        ],
        [
            Paragraph("<b>College Counselor</b>", td_bold),
            Paragraph("Prof. Ronald Mendoza", td_style),
            Paragraph("UC Banilad & LM (College OSA Desk)", td_style),
            Paragraph("<code>counselor.osa@bravespace.edu</code><br/><code>CounselorPass123!</code>", td_style)
        ],
        [
            Paragraph("<b>Anonymous Student</b>", td_bold),
            Paragraph("Student Whistleblower", td_style),
            Paragraph("Public Sanctuary Portal", td_style),
            Paragraph("<i>No Login Required (Token-Based)</i>", td_style)
        ]
    ]
    t_creds = Table(demo_creds, colWidths=[95, 125, 145, 167])
    t_creds.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_secondary),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, c_card]),
        ('PADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(t_creds)
    story.append(Spacer(1, 8))

    story.append(Paragraph("<b>Pre-Seeded Incident Tokens for Public Status Testing:</b>", body_bold))
    token_bullets = [
        "<code>BSA-2026-X8K92</code> — Grade 9 Hallway Verbal & Relational Bullying (Active in Restorative Agreement Monitoring stage with repair contract).",
        "<code>BSA-2026-R4M17</code> — Grade 10 Cyberbullying on Messenger Group Chat (Currently in Stage 1 Pre-Conference Assessment).",
        "<code>BSA-2026-C9V33</code> — College OSA Extortion & Physical Threats (Critical Triage Alert with campus security coordination).",
        "<code>BSA-2026-P2L88</code> — Gym Locker Room Incident (Formally Resolved with DepEd RA 10627 PDF Filed and signed)."
    ]
    for tb in token_bullets:
        story.append(Paragraph(f"• {tb}", bullet))

    # Build Document
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Successfully generated comprehensive multi-page PDF: {filename}")

if __name__ == "__main__":
    out_dir = os.path.dirname(os.path.abspath(__file__))
    target_pdf = os.path.join(out_dir, "BraveSpace_AI_Complete_System_Manual.pdf")
    build_pdf(target_pdf)
