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
            # Running Header
            self.setFont("Helvetica-Bold", 7.5)
            self.setFillColor(colors.HexColor("#0F172A"))
            self.drawString(36, 11 * inch - 24, "BRAVESPACE AI")
            self.setFont("Helvetica", 7.5)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(104, 11 * inch - 24, "— Complete System Modules, Operations & Navigation Guide")
            self.drawRightString(8.5 * inch - 36, 11 * inch - 24, "University of Cebu • Table 10 Guide")
            
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.6)
            self.line(36, 11 * inch - 28, 8.5 * inch - 36, 11 * inch - 28)

            # Running Footer
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.6)
            self.line(36, 30, 8.5 * inch - 36, 30)
            self.setFont("Helvetica", 7.5)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(36, 18, "University of Cebu System • Guidance & Child Protection Committee • DepEd RA 10627 & Order No. 40")
            self.drawRightString(8.5 * inch - 36, 18, f"Page {self._pageNumber} of {page_count}")
        self.restoreState()

def generate_pdf(filename: str):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=38
    )

    styles = getSampleStyleSheet()

    # Brand Colors
    c_primary = colors.HexColor("#0F172A")    # Slate 900
    c_secondary = colors.HexColor("#1E3A8A")  # Blue 900
    c_accent = colors.HexColor("#0284C7")     # Sky 600
    c_emerald = colors.HexColor("#047857")    # Emerald 700
    c_rose = colors.HexColor("#BE123C")       # Rose 700
    c_amber = colors.HexColor("#B45309")      # Amber 700
    c_body = colors.HexColor("#334155")       # Slate 700
    c_muted = colors.HexColor("#64748B")      # Slate 500
    c_card = colors.HexColor("#F8FAFC")       # Slate 50
    c_border = colors.HexColor("#CBD5E1")     # Slate 300
    c_light_sky = colors.HexColor("#F0F9FF")   # Sky 50

    # Custom Typography Styles
    title_style = ParagraphStyle(
        'CoverTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=c_primary
    )

    sub_style = ParagraphStyle(
        'CoverSub',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13.5,
        textColor=c_accent
    )

    h1_style = ParagraphStyle(
        'SectionH1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=c_secondary,
        spaceBefore=10,
        spaceAfter=4,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'SectionH2',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=13,
        textColor=c_primary,
        spaceBefore=7,
        spaceAfter=2,
        keepWithNext=True
    )

    h3_style = ParagraphStyle(
        'SectionH3',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11.5,
        textColor=c_accent,
        spaceBefore=5,
        spaceAfter=1,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'BodyMain',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=10.5,
        textColor=c_body,
        spaceAfter=3
    )

    body_bold = ParagraphStyle(
        'BodyBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=10.5,
        textColor=c_primary,
        spaceAfter=3
    )

    bullet_style = ParagraphStyle(
        'BulletItem',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.3,
        leading=10,
        textColor=c_body,
        leftIndent=10,
        firstLineIndent=-6,
        spaceAfter=2
    )

    nav_box_style = ParagraphStyle(
        'NavBoxText',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.3,
        leading=9.5,
        textColor=c_secondary
    )

    callout_style = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=7.5,
        leading=10.5,
        textColor=c_body
    )

    th_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7,
        leading=9,
        textColor=colors.white
    )

    td_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=6.8,
        leading=8.8,
        textColor=c_body
    )

    td_center = ParagraphStyle(
        'TableCellCenter',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9.5,
        alignment=1,
        textColor=c_primary
    )

    td_bold = ParagraphStyle(
        'TableCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=6.8,
        leading=8.8,
        textColor=c_primary
    )

    story = []

    # ==================== PAGE 1: TITLE BANNER & EXECUTIVE SUMMARY ====================
    banner_data = [
        [
            Paragraph("<b>UNIVERSITY OF CEBU SYSTEM • CEBU, PHILIPPINES</b><br/>"
                      "<b>STUDENT WELFARE, GUIDANCE & RESTORATIVE JUSTICE NETWORK</b>",
                      ParagraphStyle('BannerL', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=7.5, leading=9.5, textColor=colors.HexColor("#0369A1"))),
            Paragraph("<b>OFFICIAL SYSTEM OPERATIONS GUIDE</b><br/>ALIGNED WITH TABLE 10: LIST OF MODULES",
                      ParagraphStyle('BannerR', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=7.5, leading=9.5, alignment=2, textColor=c_muted))
        ]
    ]
    t_banner = Table(banner_data, colWidths=[330, 210])
    t_banner.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F0F9FF")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#BAE6FD")),
        ('PADDING', (0,0), (-1,-1), 5),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(t_banner)
    story.append(Spacer(1, 6))

    story.append(Paragraph("BraveSpace AI: System Modules, Operation & Navigation Guide", title_style))
    story.append(Spacer(1, 2))
    story.append(Paragraph("A Complete Handbook Explaining System Meaning, Workflow Operations, and Exact UI Navigation for all 6 Modules", sub_style))
    story.append(Spacer(1, 4))
    story.append(HRFlowable(width="100%", thickness=1.2, color=c_secondary, spaceAfter=6))

    # Executive Context Box
    intro_p = Paragraph(
        "<b>Handbook Purpose & Context:</b> This documentation serves as the comprehensive operational guide for the "
        "<b>BraveSpace AI</b> platform deployed across the University of Cebu system (UC Main, UC Banilad, UC Lapu-Lapu & Mandaue, UC METC, and UC Prieto). "
        "It details the architecture, legal significance, operational flows, and step-by-step navigation for all <b>6 Modules and 29 Submodules</b> "
        "established in <b>Table 10 (List of Modules)</b> of the Capstone Project manuscript. "
        "BraveSpace AI complies strictly with Philippine educational mandates: <b>DepEd Order No. 40, s. 2012</b> (Child Protection Policy), "
        "<b>Anti-Bullying Act of 2013 (RA 10627)</b>, <b>Safe Spaces Act (RA 11313)</b>, and the <b>Data Privacy Act of 2012 (RA 10173)</b>.",
        body_style
    )
    t_intro = Table([[intro_p]], colWidths=[540])
    t_intro.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
        ('BOX', (0,0), (-1,-1), 0.75, c_border),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_intro)
    story.append(Spacer(1, 6))

    # ==================== TABLE 10 MASTER MATRIX ====================
    story.append(Paragraph("Table 10: Official List of Modules & Role Matrix", h1_style))
    story.append(Paragraph("The system implements 6 functional modules allocated across project developers, validated by 3 system user roles:", body_style))
    story.append(Spacer(1, 3))

    table_10_data = [
        [
            Paragraph("Programmer", th_style),
            Paragraph("Modules & Submodules", th_style),
            Paragraph("Student", th_style),
            Paragraph("Counselor", th_style),
            Paragraph("Admin", th_style),
            Paragraph("Core Function / Output", th_style)
        ],
        # Module 1
        [
            Paragraph("<b>Auron, Lordjay</b>", td_bold),
            Paragraph("<b>Module 1: Anonymous Reporting Module</b><br/>"
                      "1.1 Submit Incident Report<br/>"
                      "1.2 AI-Guided Interview<br/>"
                      "1.3 Upload Image Evidence<br/>"
                      "1.4 Select Incident Category<br/>"
                      "1.5 Receive Report Token<br/>"
                      "1.6 Check Report Status", td_style),
            Paragraph("✓<br/>✓<br/>✓<br/>✓<br/>✓<br/>✓", td_center),
            Paragraph("-<br/>-<br/>-<br/>-<br/>-<br/>-", td_center),
            Paragraph("-<br/>-<br/>-<br/>-<br/>-<br/>-", td_center),
            Paragraph("Zero-login intake sanctuary; token generation (`BSA-YYYY-XXXXX`); 5-question empathetic guided interview; metadata-safe photo uploads; public timeline tracker & 2-way chat.", td_style)
        ],
        [
            Paragraph("Points Subtotal", td_bold),
            Paragraph("<i>Module 1 Points (1 pt per module per user)</i>", td_style),
            Paragraph("<b>6</b>", td_center),
            Paragraph("0", td_center),
            Paragraph("0", td_center),
            Paragraph("Total Module 1 Points: 6", td_style)
        ],
        # Module 2
        [
            Paragraph("<b>Manto, Christian Reeve</b>", td_bold),
            Paragraph("<b>Module 2: AI Triage Module</b><br/>"
                      "2.1 Text Analysis<br/>"
                      "2.2 Image Analysis<br/>"
                      "2.3 Severity Classification<br/>"
                      "2.4 Incident Categorization<br/>"
                      "2.5 Auto-Route to Department<br/>"
                      "2.6 EXIF Metadata Stripping", td_style),
            Paragraph("-<br/>-<br/>-<br/>-<br/>-<br/>-", td_center),
            Paragraph("✓<br/>✓<br/>✓<br/>✓<br/>✓<br/>-", td_center),
            Paragraph("-<br/>-<br/>-<br/>-<br/>✓<br/>✓", td_center),
            Paragraph("Multimodal NLP scoring (0–100 threat index); sentiment evaluation; RA 10627 legal classification; Pillow EXIF GPS/device purging; auto-assignment to K-12 CPC vs College OSA.", td_style)
        ],
        [
            Paragraph("Points Subtotal", td_bold),
            Paragraph("<i>Module 2 Points (1 pt per module per user)</i>", td_style),
            Paragraph("0", td_center),
            Paragraph("<b>5</b>", td_center),
            Paragraph("<b>2</b>", td_center),
            Paragraph("Total Module 2 Points: 7", td_style)
        ],
        # Module 3
        [
            Paragraph("<b>Subrian, Kylle Vincent</b>", td_bold),
            Paragraph("<b>Module 3: Case Management Dashboard</b><br/>"
                      "3.1 View Assigned Cases<br/>"
                      "3.2 Filter and Sort Cases<br/>"
                      "3.3 View Case Details<br/>"
                      "3.4 Update Case Status<br/>"
                      "3.5 Add Case Notes<br/>"
                      "3.6 Real-Time Notifications<br/>"
                      "3.7 Admin Dashboard Overview", td_style),
            Paragraph("-<br/>-<br/>-<br/>-<br/>-<br/>-<br/>-", td_center),
            Paragraph("✓<br/>✓<br/>✓<br/>✓<br/>✓<br/>✓<br/>-", td_center),
            Paragraph("-<br/>✓<br/>✓<br/>✓<br/>-<br/>✓<br/>✓", td_center),
            Paragraph("Counselor priority queue; dynamic filtering by status, severity & campus; interactive case drawer; timestamped counselor log; real-time critical alert banners; admin charts & telemetry.", td_style)
        ],
        [
            Paragraph("Points Subtotal", td_bold),
            Paragraph("<i>Module 3 Points (1 pt per module per user)</i>", td_style),
            Paragraph("0", td_center),
            Paragraph("<b>6</b>", td_center),
            Paragraph("<b>5</b>", td_center),
            Paragraph("Total Module 3 Points: 11", td_style)
        ],
        # Module 4
        [
            Paragraph("<b>Lim, Ryan Bryle</b>", td_bold),
            Paragraph("<b>Module 4: Restorative Justice Workflow Module</b><br/>"
                      "4.1 Pre-Conference Assessment<br/>"
                      "4.2 Schedule Mediation Session<br/>"
                      "4.3 Record Mediation Outcome<br/>"
                      "4.4 Behavioral Agreement Tracking<br/>"
                      "4.5 Case Closure", td_style),
            Paragraph("-<br/>-<br/>-<br/>-<br/>-", td_center),
            Paragraph("✓<br/>✓<br/>✓<br/>✓<br/>✓", td_center),
            Paragraph("-<br/>-<br/>-<br/>✓<br/>✓", td_center),
            Paragraph("Digital RJ pipeline: Step 1 Readiness safety gate (1–5 scores); Step 2 Peace Circle scheduler & consensus recorder; Step 3 Behavioral Compact tracking; Step 4 Verified case resolution.", td_style)
        ],
        [
            Paragraph("Points Subtotal", td_bold),
            Paragraph("<i>Module 4 Points (1 pt per module per user)</i>", td_style),
            Paragraph("0", td_center),
            Paragraph("<b>5</b>", td_center),
            Paragraph("<b>2</b>", td_center),
            Paragraph("Total Module 4 Points: 7", td_style)
        ],
        # Module 5
        [
            Paragraph("<b>Auron, Lordjay</b>", td_bold),
            Paragraph("<b>Module 5: Compliance Report Generation Module</b><br/>"
                      "5.1 Generate DepEd Incident Report<br/>"
                      "5.2 Download Report<br/>"
                      "5.3 Summary Analytics Report", td_style),
            Paragraph("-<br/>-<br/>-", td_center),
            Paragraph("✓<br/>✓<br/>-", td_center),
            Paragraph("✓<br/>✓<br/>✓", td_center),
            Paragraph("1-click ReportLab PDF engine: Official DepEd Order No. 40 CPC incident registry with principal signature blocks; OSA grievance summaries; aggregate compliance analytics.", td_style)
        ],
        [
            Paragraph("Points Subtotal", td_bold),
            Paragraph("<i>Module 5 Points (1 pt per module per user)</i>", td_style),
            Paragraph("0", td_center),
            Paragraph("<b>2</b>", td_center),
            Paragraph("<b>3</b>", td_center),
            Paragraph("Total Module 5 Points: 5", td_style)
        ],
        # Module 6
        [
            Paragraph("<b>Manto, Christian Reeve</b>", td_bold),
            Paragraph("<b>Module 6: User Account & System Administration</b><br/>"
                      "6.1 Create Staff Account<br/>"
                      "6.2 Assign Role and Department<br/>"
                      "6.3 Manage Staff Accounts<br/>"
                      "6.4 Staff Login / Logout<br/>"
                      "6.5 System Activity Logs<br/>"
                      "6.6 Update System Settings", td_style),
            Paragraph("-<br/>-<br/>-<br/>-<br/>-<br/>-", td_center),
            Paragraph("-<br/>-<br/>-<br/>✓<br/>-<br/>-", td_center),
            Paragraph("✓<br/>✓<br/>✓<br/>✓<br/>✓<br/>✓", td_center),
            Paragraph("Staff provisioning modal; RBAC & desk assignment (K-12 CPC vs College OSA); account status toggles; JWT session control; immutable audit trail; institutional calendar & SLA config.", td_style)
        ],
        [
            Paragraph("Points Subtotal", td_bold),
            Paragraph("<i>Module 6 Points (1 pt per module per user)</i>", td_style),
            Paragraph("0", td_center),
            Paragraph("<b>1</b>", td_center),
            Paragraph("<b>6</b>", td_center),
            Paragraph("Total Module 6 Points: 7", td_style)
        ],
        # Total Summary Row
        [
            Paragraph("<b>TOTALS</b>", td_bold),
            Paragraph("<b>Total Number of Modules: 6 (29 Submodules)</b>", td_bold),
            Paragraph("<b>6</b>", td_center),
            Paragraph("<b>19</b>", td_center),
            Paragraph("<b>18</b>", td_center),
            Paragraph("<b>Total Points Distributed: 43</b>", td_bold)
        ]
    ]

    t_table_10 = Table(table_10_data, colWidths=[90, 160, 40, 45, 40, 165])
    t_table_10.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_secondary),
        ('ALIGN', (0,0), (-1,0), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('BACKGROUND', (0,1), (-1,1), colors.white),
        ('BACKGROUND', (0,2), (-1,2), colors.HexColor("#F1F5F9")),
        ('BACKGROUND', (0,3), (-1,3), colors.white),
        ('BACKGROUND', (0,4), (-1,4), colors.HexColor("#F1F5F9")),
        ('BACKGROUND', (0,5), (-1,5), colors.white),
        ('BACKGROUND', (0,6), (-1,6), colors.HexColor("#F1F5F9")),
        ('BACKGROUND', (0,7), (-1,7), colors.white),
        ('BACKGROUND', (0,8), (-1,8), colors.HexColor("#F1F5F9")),
        ('BACKGROUND', (0,9), (-1,9), colors.white),
        ('BACKGROUND', (0,10), (-1,10), colors.HexColor("#F1F5F9")),
        ('BACKGROUND', (0,11), (-1,11), colors.white),
        ('BACKGROUND', (0,12), (-1,12), colors.HexColor("#F1F5F9")),
        ('BACKGROUND', (0,13), (-1,13), colors.HexColor("#E2E8F0")),
        ('PADDING', (0,0), (-1,-1), 3.5),
    ]))
    story.append(t_table_10)
    story.append(Spacer(1, 8))

    # ==================== USER PORTALS & NAVIGATION SHORTCUTS ====================
    story.append(Paragraph("System Portals & Default User Credentials", h1_style))
    story.append(Paragraph("The system has three access personas with distinct privileges and navigation views:", body_style))
    story.append(Spacer(1, 2))

    users_data = [
        [
            Paragraph("Portal / Role", th_style),
            Paragraph("Demo User Name", th_style),
            Paragraph("Assigned Unit / Desk", th_style),
            Paragraph("Login Email / Credential", th_style),
            Paragraph("How to Access / Navigate", th_style)
        ],
        [
            Paragraph("<b>Public Student</b><br/>(Zero Login)", td_bold),
            Paragraph("Anonymous Student", td_style),
            Paragraph("All UC Campuses (Public)", td_style),
            Paragraph("<i>No account or password needed</i>", td_style),
            Paragraph("Default landing page (`http://localhost:5173`). Click <b>'Submit Incident Intake'</b> or <b>'Track Case Token'</b> in top navigation.", td_style)
        ],
        [
            Paragraph("<b>K-12 Counselor</b><br/>(Child Protection)", td_bold),
            Paragraph("Maria Corazon Dela Cruz, RGC", td_style),
            Paragraph("UC Main Campus (DepEd K-12 CPC Desk)", td_style),
            Paragraph("`counselor.k12@bravespace.edu`<br/>Pass: `CounselorPass123!`", td_style),
            Paragraph("Click <b>'Faculty / Staff Login'</b> (top right) $\\rightarrow$ select K-12 Counselor quick tile $\\rightarrow$ automatically opens <b>'Case Priority Queue'</b>.", td_style)
        ],
        [
            Paragraph("<b>College Counselor</b><br/>(Student Affairs)", td_bold),
            Paragraph("Prof. Ronald Mendoza", td_style),
            Paragraph("UC Banilad & LM (College OSA Desk)", td_style),
            Paragraph("`counselor.osa@bravespace.edu`<br/>Pass: `CounselorPass123!`", td_style),
            Paragraph("Click <b>'Faculty / Staff Login'</b> $\\rightarrow$ select College OSA quick tile $\\rightarrow$ opens <b>'Case Priority Queue'</b> filtered for Tertiary cases.", td_style)
        ],
        [
            Paragraph("<b>System Admin</b><br/>(Full Privileges)", td_bold),
            Paragraph("Dr. Alicia Santos", td_style),
            Paragraph("University of Cebu Executive Administration", td_style),
            Paragraph("`admin@bravespace.edu`<br/>Pass: `AdminPass123!`", td_style),
            Paragraph("Click <b>'Faculty / Staff Login'</b> $\\rightarrow$ select System Admin quick tile $\\rightarrow$ opens <b>'Executive Analytics Dashboard'</b> with Staff & Audit menus.", td_style)
        ]
    ]

    t_users = Table(users_data, colWidths=[90, 105, 115, 115, 115])
    t_users.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_secondary),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('PADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_users)

    story.append(PageBreak())

    # ==================== PAGE 2: MODULE 1 DEEP DIVE ====================
    story.append(Paragraph("Module 1: Anonymous Reporting Module", h1_style))
    story.append(Paragraph("<b>Assigned Programmer:</b> Auron, Lordjay &nbsp;|&nbsp; <b>User Role:</b> Student (6 Points) &nbsp;|&nbsp; <b>Component:</b> `ReportWizard.tsx`, `TokenTracker.tsx`", sub_style))
    story.append(Spacer(1, 4))

    m1_desc = (
        "<b>Conceptual Meaning & Legal Objective:</b> Under Philippine RA 10627 and the Data Privacy Act (RA 10173), "
        "fear of retaliation and social stigma are the primary causes of unreported bullying. Module 1 creates a safe, zero-data-footprint "
        "whistleblower intake sanctuary where students submit reports with <b>no registration, no email address, no IP logging, and no device fingerprinting</b>. "
        "Upon submission, a cryptographic tracking token is issued, enabling the student to check progress and communicate confidentially with counselors."
    )
    story.append(Paragraph(m1_desc, body_style))
    story.append(Spacer(1, 4))

    # Submodules 1.1 to 1.6
    submodules_m1 = [
        ("1.1 Submit Incident Report",
         "The entry gateway for students to document an incident without logging in.",
         "From homepage, click <b>'Submit Incident Intake'</b> in the top navigation bar. Complete Step 1 (Campus & Department), Step 2 (Bullying Typology), Step 3 (Whistleblower Narrative), and Step 4 (Evidence Attachment), then click <b>'Submit Anonymous Report Now'</b>.",
         "Invokes `POST /api/v1/reports`. Creates an immutable record in `incident_reports` table, triggers AI triage evaluation in real time, creates a corresponding case docket in `cases` table, and returns an encrypted response payload."),

        ("1.2 AI-Guided Interview",
         "A restorative cognitive-interview assistant that guides distressed students through empathetic, non-retraumatizing reflection prompts.",
         "Inside Step 3 of the Reporting Wizard, toggle the switch: <b>'Switch to AI-Guided Empathetic Reflection Mode'</b>.",
         "Presents 5 guided restorative reflection questions: (1) How did the situation start? (2) Setting & individuals involved? (3) Specific words or actions? (4) Current physical/emotional safety? (5) Desired counselor support? As the student answers, the client dynamically compiles a coherent, factual narrative formatted with bullet points into the intake record."),

        ("1.3 Upload Image Evidence",
         "Digital evidence intake accepting screenshots of cyberbullying group chats, text messages, or photos of physical harm/vandalism.",
         "Navigate to <b>Step 4 (Supporting Evidence)</b> of the Reporting Wizard. Drag-and-drop or click <b>'Choose File'</b> to select image files (`.png`, `.jpg`, `.jpeg`, `.webp`).",
         "Files are immediately dispatched to `POST /api/v1/evidence/upload`. The backend intercepts raw byte streams, passes them to the Pillow (PIL) sanitization engine, deletes all EXIF/GPS/hardware tags, re-encodes clean image files, and links evidence records to the report."),

        ("1.4 Select Incident Category",
         "Structured classification aligning student complaints with legal bullying categories under Philippine Anti-Bullying Act (RA 10627 Sec. 2).",
         "Navigate to <b>Step 2 (Bullying Typology)</b> of the Reporting Wizard.",
         "Interactive tactile chips allow selecting: <i>Verbal Bullying</i> (name-calling, slurs), <i>Physical Bullying</i> (hitting, tripping), <i>Cyberbullying</i> (social media, GC doxxing), <i>Social Bullying</i> (exclusion, rumors), or <i>Gender-Based Harassment</i> (Safe Spaces Act). Student also selects campus location (Hallway, Cafeteria, Restroom, Online) and frequency."),

        ("1.5 Receive Report Token",
         "Generates a cryptographic 10-character alphanumeric tracking token replacing traditional student identity credentials.",
         "Displayed on the modal screen immediately following successful submission in Step 4.",
         "The backend executes `generate_anonymous_token()` (`BSA-YYYY-XXXXX`). The modal renders the token in large high-contrast monospace font, provides a 1-click <b>'Copy Token'</b> button, displays a safety reminder to save the code, and offers a direct link to the Case Tracker."),

        ("1.6 Check Report Status",
         "Public tracking portal allowing the student to view live case progress and exchange confidential messages with counselors.",
         "Click <b>'Track Case Token'</b> in the top navigation bar. Enter token (e.g., `BSA-2026-X8K92`) into the search input and click <b>'Track Case'</b>.",
         "Calls `GET /api/v1/reports/status/{token}`. Renders a 5-step visual Restorative Justice milestone stepper (Intake Received $\\rightarrow$ AI Triaged $\\rightarrow$ Pre-Conference $\\rightarrow$ Mediation Circle $\\rightarrow$ Resolution), displays assigned counselor details, provides instant emergency hotlines, and includes a 2-way anonymous chat form calling `POST /api/v1/reports/status/{token}/messages`.")
    ]

    for sub_id, meaning, where_nav, how_works in submodules_m1:
        story.append(Paragraph(f"<b>{sub_id}</b>", h2_style))
        story.append(Paragraph(f"<b>Meaning:</b> {meaning}", body_style))
        story.append(Paragraph(f"<b>Where to Navigate:</b> {where_nav}", bullet_style))
        story.append(Paragraph(f"<b>How it Works:</b> {how_works}", bullet_style))
        story.append(Spacer(1, 2))

    story.append(PageBreak())

    # ==================== PAGE 3: MODULE 2 DEEP DIVE ====================
    story.append(Paragraph("Module 2: AI Triage Module", h1_style))
    story.append(Paragraph("<b>Assigned Programmer:</b> Manto, Christian Reeve &nbsp;|&nbsp; <b>User Roles:</b> Counselor (5 Points), Admin (2 Points) &nbsp;|&nbsp; <b>Service:</b> `ai_triage.py`, `exif_stripper.py`", sub_style))
    story.append(Spacer(1, 4))

    m2_desc = (
        "<b>Conceptual Meaning & Legal Objective:</b> High volume of reports often creates bottlenecks in school guidance offices, "
        "delaying life-saving interventions for severe cases. Module 2 functions as an automated multimodal triage engine. "
        "It performs Natural Language Processing (NLP) on incident descriptions, applies keyword threat heuristics, determines risk tiers "
        "under RA 10627, automatically routes cases to the correct educational desk, and sanitizes image evidence to protect student privacy under RA 10173."
    )
    story.append(Paragraph(m2_desc, body_style))
    story.append(Spacer(1, 4))

    submodules_m2 = [
        ("2.1 Text Analysis (Counselor)",
         "Evaluates narrative language patterns, emotional distress markers, and threat indicators in both English and Tagalog.",
         "Log in as Counselor $\\rightarrow$ Click <b>'Case Priority Queue'</b> $\\rightarrow$ Click <b>'Inspect Case File'</b> on any incident $\\rightarrow$ View <b>Tab 1: Incident & AI Triage</b>.",
         "Analyzes narrative using `analyze_incident_report()`. Evaluates linguistic sentiment (-1.0 to +1.0), matches keyword threat vectors (e.g., suicide, weapons, blackmail, 'papatayin', 'suntukin'), calculates threat scores, and outputs a contextual reasoning summary."),

        ("2.2 Image Analysis (Counselor)",
         "Digital verification of attached photographic evidence ensuring evidence authenticity while confirming metadata sanitation.",
         "Inside the Counselor Case Record Drawer $\\rightarrow$ View <b>Tab 1: Incident & AI Triage</b> $\\rightarrow$ Scroll down to <b>'Sanitized Evidence Gallery'</b>.",
         "The system reads sanitized image files from the encrypted storage vault (`/uploads`). Counselor can inspect uploaded screenshots, view file dimensions and format, and examine the cryptographic metadata removal audit receipt confirming zero device tracking leakage."),

        ("2.3 Severity Classification (Counselor)",
         "Calculates an objective 0–100 threat index score and categorizes incidents into four standardized intervention tiers.",
         "Visible as a color-coded chip in the <b>Case Queue Docket</b> and in the top-right header of the <b>Case Record Drawer</b>.",
         "Scoring logic: Baseline (30) + Frequency weight (Ongoing = +25, Few times = +15) + Location hazard (Restroom/Isolated = +10, Online = +8) + Trigger words (Critical keywords = +35, High keywords = +20) + Evidence attached (+5). Thresholds: <b>Critical (80–100)</b>, <b>High (60–79)</b>, <b>Moderate (40–59)</b>, <b>Low (15–39)</b>."),

        ("2.4 Incident Categorization (Counselor)",
         "Automated legal typology mapping aligning reported behavior with specific provisions of Philippine Republic Acts.",
         "Displayed in the AI Triage evaluation card inside <b>Tab 1 of Case Record Drawer</b>.",
         "Classifies incidents into legal categories: <i>RA 10627 Sec. 2a (Physical Bullying)</i>, <i>Sec. 2b (Verbal Bullying)</i>, <i>Sec. 2c (Social/Relational Bullying)</i>, <i>Sec. 2d (Cyberbullying)</i>, or <i>RA 11313 / DepEd Order 40 (Gender-Based Harassment)</i> with calculated model confidence (82%–94%)."),

        ("2.5 Auto-Route to Department (Counselor, Admin)",
         "Decentralized educational routing ensuring basic education complaints reach Child Protection Committees while college incidents reach Student Affairs.",
         "Visible in <b>Case Priority Queue</b> filter bar and in <b>Tab 1 of Case Record Drawer</b> under 'Routed Desk'.",
         "The engine inspects educational level (`K12_BasicEd` vs `College_OSA`) and narrative vocabulary. Automatically assigns the case to designated registered guidance counselors (`counselor_id`) registered to that department and sets initial case docket status to ACTIVE."),

        ("2.6 EXIF Metadata Stripping (Admin)",
         "Cryptographic privacy barrier purging embedded GPS coordinates, camera serial numbers, and hardware identifiers to prevent whistleblower deanonymization.",
         "Log in as Admin $\\rightarrow$ Click <b>'System Security Audit Log'</b> to inspect image sanitation events, or view audit logs in `AuditLogViewer.tsx`.",
         "Executed by `strip_exif_metadata()` in `exif_stripper.py`. Opens raw image bytes in memory, extracts pixel arrays, deletes all EXIF/IPTC/XMP header dictionaries, purges GPS tags (lat/long/alt), and re-encodes clean WebP/PNG images. Logs an audit receipt confirming purged headers.")
    ]

    for sub_id, meaning, where_nav, how_works in submodules_m2:
        story.append(Paragraph(f"<b>{sub_id}</b>", h2_style))
        story.append(Paragraph(f"<b>Meaning:</b> {meaning}", body_style))
        story.append(Paragraph(f"<b>Where to Navigate:</b> {where_nav}", bullet_style))
        story.append(Paragraph(f"<b>How it Works:</b> {how_works}", bullet_style))
        story.append(Spacer(1, 2))

    story.append(PageBreak())

    # ==================== PAGE 4: MODULE 3 DEEP DIVE ====================
    story.append(Paragraph("Module 3: Case Management Dashboard", h1_style))
    story.append(Paragraph("<b>Assigned Programmer:</b> Subrian, Kylle Vincent &nbsp;|&nbsp; <b>User Roles:</b> Counselor (6 Points), Admin (5 Points) &nbsp;|&nbsp; <b>Component:</b> `CaseQueue.tsx`, `CaseDetailModal.tsx`", sub_style))
    story.append(Spacer(1, 4))

    m3_desc = (
        "<b>Conceptual Meaning & Legal Objective:</b> Traditional paper-based disciplinary logs result in misplaced grievance forms, "
        "unmonitored retaliation, and compliance failures during annual DepEd audits. Module 3 centralizes incident triage into an "
        "electronic case management record (EMR). Guidance counselors prioritize high-risk incidents, monitor compliance milestones, "
        "and maintain immutable case logs aligned with the procedural guidelines of DepEd Order No. 40, s. 2012."
    )
    story.append(Paragraph(m3_desc, body_style))
    story.append(Spacer(1, 4))

    submodules_m3 = [
        ("3.1 View Assigned Cases (Counselor)",
         "The primary operational docket displaying all open, active, and monitored bullying cases assigned to the authenticated counselor.",
         "Log in as Counselor $\\rightarrow$ automatically lands on <b>'Case Priority Queue'</b> (or click 'Case Priority Queue' in top navbar).",
         "Calls `GET /api/v1/cases`. Renders summary cards with incident token, school branch, legal category, severity badge, assigned counselor, and time elapsed. Shows high-contrast summary counters (Total Incidents, Critical Escorts, Active RJ Cases, Resolved)."),

        ("3.2 Filter and Sort Cases (Counselor, Admin)",
         "Dynamic multi-dimensional search tool enabling counselors to locate urgent incidents across campuses and categories.",
         "At the top of the <b>Case Priority Queue</b>, interact with the Search bar and dropdown filter chips.",
         "Supports filtering by: <b>Department</b> (All, DepEd K-12, College OSA), <b>Severity Tier</b> (All, Critical, High, Moderate, Low), and <b>Case Status</b> (All, Pending, Active, Pre-Conference, Mediation, Resolved). Also performs real-time client-side substring matching on tokens, descriptions, and categories."),

        ("3.3 View Case Details (Counselor, Admin)",
         "Deep-dive Electronic Case Record (EMR) drawer containing the comprehensive multi-tab case dossier.",
         "Click <b>'Inspect Incident'</b> or <b>'Open Dossier'</b> on any case card in the queue docket.",
         "Invokes `GET /api/v1/cases/{case_id}` and launches `CaseDetailModal.tsx`. Contains 7 functional tabs: (1) Incident & AI Triage, (2) Restorative Pre-Conference, (3) Mediation Circle, (4) Behavioral Repair Compact, (5) 2-Way Anonymous Chat, (6) Counselor Log, and (7) Closure Protocol."),

        ("3.4 Update Case Status (Counselor, Admin)",
         "State-machine controller advancing cases along the disciplinary and restorative justice pipeline.",
         "Inside the Case Detail Modal, select any workflow tab or open <b>Tab 7: Closure Protocol</b>.",
         "Calls `PUT /api/v1/cases/{case_id}/status`. Updates case state across valid transitions: `PENDING` $\\rightarrow$ `ACTIVE` $\\rightarrow$ `PRE_CONFERENCE` $\\rightarrow$ `MEDIATION` $\\rightarrow$ `AGREEMENT_MONITORING` $\\rightarrow$ `RESOLVED`. Synchronizes report status and public token tracking view."),

        ("3.5 Add Case Notes (Counselor)",
         "An immutable, timestamped chronological case ledger documenting guardian meetings, interviews, and disciplinary observations.",
         "Inside Case Detail Modal $\\rightarrow$ Open <b>Tab 6: Counselor Log</b> $\\rightarrow$ Type note in the textarea $\\rightarrow$ Click <b>'Append to Case Log'</b>.",
         "Appends counselor's entry prefixed with `[YYYY-MM-DD HH:MM]` to the `case_notes` database column. Entries are preserved permanently for administrative and legal accountability during DepEd audits."),

        ("3.6 Real-Time Notifications (Counselor, Admin)",
         "High-priority incoming alert system that flags life-threatening or violent incidents requiring immediate institutional response within 2 hours.",
         "Appears automatically at the top of the <b>Case Priority Queue</b> as a glowing crimson alert banner when a Critical incident is present.",
         "Monitors incoming reports with `threat_score >= 80` or `Critical` severity. Emits a pulsing alert indicator with sound/visual cue: <i>'REAL-TIME ALERT (MODULE 3.6): Incoming High-Priority Incident'</i>. Includes a direct 1-click button: <b>'Inspect Incident Now'</b>."),

        ("3.7 Admin Dashboard Overview (Admin)",
         "Executive institutional safety telemetry console displaying university-wide bullying statistics, SLA metrics, and compliance rates.",
         "Log in as Admin $\\rightarrow$ Click <b>'Executive Safety & Telemetry'</b> in top navigation (or view `AnalyticsDashboard.tsx`).",
         "Calls `GET /api/v1/compliance/analytics`. Renders interactive Recharts data visualizations: Monthly Trend Line Chart (Reports vs Resolutions), Severity Tier Breakdown Pie Chart, Bullying Typology Bar Chart, Restorative Success Rate (94%+), and Average Response SLA (<4 hours).")
    ]

    for sub_id, meaning, where_nav, how_works in submodules_m3:
        story.append(Paragraph(f"<b>{sub_id}</b>", h2_style))
        story.append(Paragraph(f"<b>Meaning:</b> {meaning}", body_style))
        story.append(Paragraph(f"<b>Where to Navigate:</b> {where_nav}", bullet_style))
        story.append(Paragraph(f"<b>How it Works:</b> {how_works}", bullet_style))
        story.append(Spacer(1, 2))

    story.append(PageBreak())

    # ==================== PAGE 5: MODULE 4 DEEP DIVE ====================
    story.append(Paragraph("Module 4: Restorative Justice Workflow Module", h1_style))
    story.append(Paragraph("<b>Assigned Programmer:</b> Lim, Ryan Bryle &nbsp;|&nbsp; <b>User Roles:</b> Counselor (5 Points), Admin (2 Points) &nbsp;|&nbsp; <b>Component:</b> `PreConferenceForm.tsx`, `MediationManager.tsx`, `AgreementTracker.tsx`", sub_style))
    story.append(Spacer(1, 4))

    m4_desc = (
        "<b>Conceptual Meaning & Legal Objective:</b> DepEd Order No. 40, s. 2012 mandates that schools adopt restorative practices "
        "rather than purely punitive measures (suspensions/expulsions) which often exacerbate trauma and hostility. "
        "Restorative Justice (RJ) repairs harm, holds offenders accountable, and reintegrates both parties into a safe school environment. "
        "Module 4 digitizes the 4-phase RJ pipeline with step-enforced safety gates preventing premature or coercive peace circles."
    )
    story.append(Paragraph(m4_desc, body_style))
    story.append(Spacer(1, 4))

    submodules_m4 = [
        ("4.1 Pre-Conference Assessment (Counselor)",
         "Step 1 in the Restorative Justice pipeline: Mandatory psychological readiness evaluation and safety screening before any joint dialogue.",
         "Open Case Record Drawer $\\rightarrow$ Click <b>Tab 2: Pre-Conference</b>.",
         "Executes `PreConferenceForm.tsx`. Counselor rates: (1) Victim Readiness & Emotional Safety (1–5 scale), (2) Offender Accountability & Remorse (1–5 scale), (3) Power Imbalance Verification (toggle), and (4) Voluntary Consent (toggle). If readiness $\\ge 3$ and no severe power coercion exists, the system awards <b>'RJ CLEARED'</b> status. Dispatches `POST /api/v1/restorative/cases/{case_id}/pre-conference`."),

        ("4.2 Schedule Mediation Session (Counselor)",
         "Step 2 (Phase A): Facilitates scheduling of confidential restorative peace circle conferences at the campus guidance office.",
         "Open Case Record Drawer $\\rightarrow$ Click <b>Tab 3: Peace Circle</b>.",
         "Executes `MediationManager.tsx`. Counselor sets date and time via the interactive calendar picker, defines session parameters, and saves the schedule. Dispatches `POST /api/v1/restorative/cases/{case_id}/mediation` with status `SCHEDULED`."),

        ("4.3 Record Mediation Outcome (Counselor)",
         "Step 2 (Phase B): Documents dialogue breakthroughs, mutual acknowledgments of harm, and consensus agreements reached during the peace circle.",
         "Inside <b>Tab 3: Peace Circle</b> after facilitating the conference $\\rightarrow$ Select outcome dropdown and input notes.",
         "Counselor records outcome: <b>'CONSENSUS_REACHED'</b>, <b>'PARTIAL_AGREEMENT'</b>, or <b>'FAILED_ESCALATE'</b>. Logs structured facilitator notes and drafts mutual respect pact terms (e.g., hallway space agreements, formal apology delivery). Advances case state to `MEDIATION`."),

        ("4.4 Behavioral Agreement Tracking (Counselor, Admin)",
         "Step 3: Formal digital restitution contract tracking offender commitments, positive repair actions, and monitoring frequency.",
         "Open Case Record Drawer $\\rightarrow$ Click <b>Tab 4: Repair Compact</b>.",
         "Executes `AgreementTracker.tsx`. Formulates binding repair actions (e.g., written apology, peer tutoring, 10 hours library community service). Sets monitoring schedule (Weekly, Bi-weekly, Monthly) and target completion date. Counselor logs bi-weekly check-in observations and updates compliance state (`IN_PROGRESS`, `FULFILLED`, `BREACHED`). Calls `POST /api/v1/restorative/cases/{case_id}/agreement`."),

        ("4.5 Case Closure (Counselor, Admin)",
         "Step 4: Step-enforced final resolution protocol ensuring all restorative obligations and safety checks are fulfilled before closing a case docket.",
         "Open Case Record Drawer $\\rightarrow$ Click <b>Tab 7: Closure Protocol</b> $\\rightarrow$ Input resolution summary $\\rightarrow$ Click <b>'Mark Case as Officially Resolved'</b>.",
         "Calls `POST /api/v1/restorative/cases/{case_id}/close`. Enforces pipeline validation rules: prevents closure if Pre-Conference assessment was skipped. Marks case status as `RESOLVED`, updates agreement compliance to `FULFILLED`, logs DepEd resolution timestamp, and records an immutable audit event.")
    ]

    for sub_id, meaning, where_nav, how_works in submodules_m4:
        story.append(Paragraph(f"<b>{sub_id}</b>", h2_style))
        story.append(Paragraph(f"<b>Meaning:</b> {meaning}", body_style))
        story.append(Paragraph(f"<b>Where to Navigate:</b> {where_nav}", bullet_style))
        story.append(Paragraph(f"<b>How it Works:</b> {how_works}", bullet_style))
        story.append(Spacer(1, 2))

    story.append(PageBreak())

    # ==================== PAGE 6: MODULE 5 DEEP DIVE ====================
    story.append(Paragraph("Module 5: Compliance Report Generation Module", h1_style))
    story.append(Paragraph("<b>Assigned Programmer:</b> Auron, Lordjay &nbsp;|&nbsp; <b>User Roles:</b> Counselor (2 Points), Admin (3 Points) &nbsp;|&nbsp; <b>Component:</b> `ComplianceReportModal.tsx`, `pdf_generator.py`", sub_style))
    story.append(Spacer(1, 4))

    m5_desc = (
        "<b>Conceptual Meaning & Legal Objective:</b> Under DepEd Order No. 40, s. 2012 (Sec. 16) and RA 10627 (Sec. 6), "
        "schools are legally required to submit comprehensive bullying intake records and annual statistical reports to the DepEd Division Office. "
        "Failing to document cases exposes school administrators to administrative sanctions. Module 5 automates the generation of "
        "official, audit-ready compliance PDF documents with structured legal narrative sections and formal signature blocks."
    )
    story.append(Paragraph(m5_desc, body_style))
    story.append(Spacer(1, 4))

    submodules_m5 = [
        ("5.1 Generate DepEd Incident Report (Counselor, Admin)",
         "Automated generation of official Child Protection Committee (CPC) Incident Complaint and Restorative Resolution sheets.",
         "From <b>Analytics Dashboard</b> (Admin) or top navigation, click <b>'Generate Official PDF'</b>. In the modal, select <b>'DepEd RA 10627 Official PDF'</b>, pick reporting quarter/semester, and click <b>'Generate Document'</b>.",
         "Dispatches `POST /api/v1/compliance/generate-pdf`. Uses the ReportLab engine in `pdf_generator.py` to synthesize incident narratives, AI threat evaluations, restorative conference records, and repair agreements into an official DepEd form. Includes legal compliance headers and signature lines for CPC Focal Person and School Principal."),

        ("5.2 Download Report (Counselor, Admin)",
         "Direct browser download of generated PDF audit files and access to historical compliance archives.",
         "Inside the <b>Compliance Report Generator Modal</b>, click <b>'Download Generated PDF'</b> or view the <b>'Compliance Archive & Download History'</b> table.",
         "Calls `GET /api/v1/compliance/download/{filename}`. Returns a direct `FileResponse` stream with MIME type `application/pdf`. Also lists all previously compiled reports from `compliance_reports` table for historical audit retrieval."),

        ("5.3 Summary Analytics Report (Admin)",
         "Institutional statistical reporting aggregating bullying complaints, resolution ratios, and institutional safety trends for DepEd Division audits.",
         "Log in as Admin $\\rightarrow$ Click <b>'Executive Safety & Telemetry'</b> $\\rightarrow$ View KPI cards and export summaries.",
         "Computes university-wide statistical distributions from database queries: total cases logged, restorative reconciliation rate (%), average resolution SLA (<4 hours), severity tier shares, and bullying typology distribution. Feeds into quarterly administrative board packets.")
    ]

    for sub_id, meaning, where_nav, how_works in submodules_m5:
        story.append(Paragraph(f"<b>{sub_id}</b>", h2_style))
        story.append(Paragraph(f"<b>Meaning:</b> {meaning}", body_style))
        story.append(Paragraph(f"<b>Where to Navigate:</b> {where_nav}", bullet_style))
        story.append(Paragraph(f"<b>How it Works:</b> {how_works}", bullet_style))
        story.append(Spacer(1, 2))

    story.append(Spacer(1, 6))

    # ==================== PAGE 6 (CONTINUED): MODULE 6 DEEP DIVE ====================
    story.append(Paragraph("Module 6: User Account and System Administration Module", h1_style))
    story.append(Paragraph("<b>Assigned Programmer:</b> Manto, Christian Reeve &nbsp;|&nbsp; <b>User Roles:</b> Counselor (1 Point), Admin (6 Points) &nbsp;|&nbsp; <b>Component:</b> `StaffManagement.tsx`, `AuditLogViewer.tsx`, `SystemSettings.tsx`", sub_style))
    story.append(Spacer(1, 4))

    m6_desc = (
        "<b>Conceptual Meaning & Legal Objective:</b> Protecting student data under the Data Privacy Act (RA 10173) requires strict "
        "Role-Based Access Control (RBAC), credential security, and an immutable security audit ledger. "
        "Module 6 provides administrative tools to provision counselor credentials, manage campus desk assignments, "
        "monitor system security access logs, configure academic term calendars, and set institutional SLA response parameters."
    )
    story.append(Paragraph(m6_desc, body_style))
    story.append(Spacer(1, 4))

    submodules_m6 = [
        ("6.1 Create Staff Account (Admin)",
         "Administrative provisioning modal for registering authorized guidance counselors and school officers.",
         "Log in as Admin $\\rightarrow$ Click <b>'Staff Registry'</b> in top navigation $\\rightarrow$ Click <b>'Authorize New Staff Member'</b>.",
         "Launches modal form collecting: First Name, Last Name, Email, Password, Role (`Admin` vs `Counselor`), and Department. Calls `POST /api/v1/admin/staff`. Hashes password with bcrypt, creates `users` record, and writes an audit event."),

        ("6.2 Assign Role and Department (Admin)",
         "Access-control assignment restricting counselors to their designated educational desks (DepEd K-12 CPC vs College OSA).",
         "Inside the <b>'Authorize New Staff Member'</b> modal or edit profile drawer in `StaffManagement.tsx`.",
         "Configures user's `role` and `department` fields. Counselors assigned to `K12_BasicEd` receive only basic education cases; counselors assigned to `College_OSA` receive tertiary cases."),

        ("6.3 Manage Staff Accounts (Admin)",
         "Full administrative control to activate, suspend, or update staff credentials across University of Cebu campuses.",
         "Log in as Admin $\\rightarrow$ Click <b>'Staff Registry'</b> $\\rightarrow$ Locate staff member in directory table.",
         "Admin clicks <b>'Suspend'</b> or <b>'Activate'</b> button to toggle `is_active` boolean via `PUT /api/v1/admin/staff/{user_id}`. Suspended counselors are immediately locked out from case queues."),

        ("6.4 Staff Login / Logout (Counselor, Admin)",
         "Secure authentication gateway implementing JWT tokens (HS256) and session termination.",
         "Click <b>'Faculty / Staff Login'</b> (top right). Enter institutional email and password or use the 1-click Demo Persona tiles. To log out, click <b>'Sign Out'</b> in the top navbar.",
         "Dispatches credentials to `POST /api/v1/auth/login`. Returns JWT bearer token stored in client `localStorage`. Authorizes requests using HTTP `Authorization: Bearer <token>` header. Logout purges stored tokens."),

        ("6.5 System Activity Logs (Admin)",
         "An immutable, chronologically ordered security audit ledger recording every operational action on the platform.",
         "Log in as Admin $\\rightarrow$ Click <b>'Audit Ledger'</b> in the top navigation bar.",
         "Calls `GET /api/v1/admin/audit-logs`. Displays an interactive table with: Timestamp, User Email, Action (e.g. `CREATE_STAFF`, `CLOSE_CASE`, `EXPORT_PDF`), Module, IP Address, and Event Details. Includes module filter."),

        ("6.6 Update System Settings (Admin)",
         "Institutional configuration panel for setting school calendar dates, incident notification triggers, SLA response thresholds, and department routing tags.",
         "Log in as Admin $\\rightarrow$ Click <b>'System Settings'</b> in the top navigation bar (or view `SystemSettings.tsx`).",
         "Calls `GET /api/v1/admin/settings` and `PUT /api/v1/admin/settings`. Controls: Academic Year (`SY 2025-2026`), Academic Term (`1st Semester`), Start/End Dates, Alert notification toggles, SLA response threshold hours (e.g., 4h), and department tags.")
    ]

    for sub_id, meaning, where_nav, how_works in submodules_m6:
        story.append(Paragraph(f"<b>{sub_id}</b>", h2_style))
        story.append(Paragraph(f"<b>Meaning:</b> {meaning}", body_style))
        story.append(Paragraph(f"<b>Where to Navigate:</b> {where_nav}", bullet_style))
        story.append(Paragraph(f"<b>How it Works:</b> {how_works}", bullet_style))
        story.append(Spacer(1, 2))

    story.append(PageBreak())

    # ==================== PAGE 7: STEP-BY-STEP WORKFLOW WALKTHROUGH ====================
    story.append(Paragraph("Complete End-to-End Operational Lifecycle Walkthrough", h1_style))
    story.append(Paragraph("A guided walkthrough showing how all 6 modules interact during an actual bullying report:", body_style))
    story.append(Spacer(1, 4))

    lifecycle_steps = [
        ("Step 1: Anonymous Whistleblower Lodges Complaint (Module 1)",
         "A Grade 9 student at UC Main Campus experiences cyber harassment. Without logging in, the student opens BraveSpace AI (`http://localhost:5173`), clicks <b>'Submit Incident Intake'</b>, completes the 5-question AI-guided interview, uploads a screenshot of threatening messages, and clicks submit. The student receives tracking token <b>`BSA-2026-X8K92`</b> and copies it."),

        ("Step 2: Automated Metadata Purging & AI Triage (Module 2)",
         "Before the report hits the database, the Pillow EXIF engine purges GPS coordinates and camera serials from the screenshot. The AI Triage engine calculates a threat score of <b>78/100 (High)</b>, tags the incident as <b>'Cyberbullying (RA 10627 Sec. 2d)'</b>, and auto-routes the docket to the <b>DepEd K-12 CPC Desk</b> assigned to Counselor Maria Corazon Dela Cruz."),

        ("Step 3: Counselor Triage & Notification (Module 3)",
         "Counselor Maria logs in (`counselor.k12@bravespace.edu`). The top crimson alert banner flashes the incoming High-Priority report. Maria clicks <b>'Inspect Incident Now'</b>, reviews the whistleblower narrative, inspects the sanitized screenshot, and confirms the auto-classification."),

        ("Step 4: Restorative Justice Pre-Conference Screening (Module 4.1)",
         "Maria opens <b>Tab 2: Pre-Conference</b>. She assesses the victim and offender in separate private sessions. She records Victim Readiness as 4/5, Offender Accountability as 4/5, confirms no weapon or physical coercion exists, and marks Voluntary Consent as verified. The system clears the case for restorative dialogue (<b>'RJ CLEARED'</b>)."),

        ("Step 5: Facilitated Peace Circle Conference (Module 4.2 & 4.3)",
         "Maria opens <b>Tab 3: Peace Circle</b>, schedules the mediation conference, and facilitates a 45-minute structured dialogue. The offender acknowledges harm and apologizes. Maria records the outcome as <b>'CONSENSUS_REACHED'</b> with mutual respect terms."),

        ("Step 6: Behavioral Repair Compact & Compliance Monitoring (Module 4.4)",
         "Maria opens <b>Tab 4: Repair Compact</b>. The offender signs a commitment to complete 10 hours of peer library assistance and attend bi-weekly counseling check-ins. Maria logs observations until 100% compliance is fulfilled."),

        ("Step 7: Formal Case Closure Protocol (Module 4.5)",
         "Maria opens <b>Tab 7: Closure Protocol</b>. Because all prior steps were satisfied, the system permits case closure. Maria inputs the formal resolution summary and marks the case as <b>'RESOLVED'</b>."),

        ("Step 8: Official DepEd PDF Compliance Generation (Module 5)",
         "Administrator Dr. Santos opens <b>'Generate Official PDF'</b>, selects <b>'DepEd RA 10627 Official PDF'</b>, and generates the audit document. The ReportLab engine outputs an official Child Protection Committee Complaint Sheet with signature lines, ready for submission to the DepEd Division Office."),

        ("Step 9: Security Audit Verification & System Telemetry (Module 3.7 & 6)",
         "Dr. Santos opens <b>'System Security Audit Log'</b> to confirm every step was immutably recorded with timestamps and IP addresses, verifying complete institutional accountability.")
    ]

    for title, desc in lifecycle_steps:
        story.append(Paragraph(f"<b>{title}</b>", h2_style))
        story.append(Paragraph(desc, body_style))
        story.append(Spacer(1, 2))

    story.append(Spacer(1, 6))

    # Sign-off box
    signoff_p = Paragraph(
        "<b>Certification of Implementation:</b> All 6 Modules and 29 Submodules in Table 10 of the BraveSpace AI "
        "system architecture are fully constructed, connected to active REST APIs, covered by automated test suites, "
        "and production-ready for University of Cebu campus deployment.",
        body_bold
    )
    t_signoff = Table([[signoff_p]], colWidths=[540])
    t_signoff.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F0FDF4")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#86EFAC")),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_signoff)

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Successfully generated documentation PDF: {filename}")

if __name__ == "__main__":
    out_pdf = "BraveSpace_AI_Modules_Navigation_Guide.pdf"
    generate_pdf(out_pdf)
