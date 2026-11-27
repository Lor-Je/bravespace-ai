import os
import sys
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
            self.drawString(104, 11 * inch - 24, "— Real-Life Incident Scenario & Restorative Operations Workflow")
            self.drawRightString(8.5 * inch - 36, 11 * inch - 24, "University of Cebu • Real-World Case Study")
            
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.6)
            self.line(36, 11 * inch - 28, 8.5 * inch - 36, 11 * inch - 28)

            # Running Footer
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.6)
            self.line(36, 30, 8.5 * inch - 36, 30)
            self.setFont("Helvetica", 7.5)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(36, 18, "University of Cebu System • Guidance & Child Protection Network • DepEd Order No. 40 & RA 10627 Case Protocol")
            self.drawRightString(8.5 * inch - 36, 18, f"Page {self._pageNumber} of {page_count}")
        self.restoreState()

def build_scenario_pdf(filename: str):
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

    # Typography Styles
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
        fontSize=11.5,
        leading=15.5,
        textColor=c_secondary,
        spaceBefore=9,
        spaceAfter=3,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'SectionH2',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=12.5,
        textColor=c_primary,
        spaceBefore=6,
        spaceAfter=2,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'BodyMain',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.3,
        leading=10.3,
        textColor=c_body,
        spaceAfter=3
    )

    body_bold = ParagraphStyle(
        'BodyBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.3,
        leading=10.3,
        textColor=c_primary,
        spaceAfter=3
    )

    bullet_style = ParagraphStyle(
        'BulletItem',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.2,
        leading=9.8,
        textColor=c_body,
        leftIndent=10,
        firstLineIndent=-6,
        spaceAfter=2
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

    td_bold = ParagraphStyle(
        'TableCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=6.8,
        leading=8.8,
        textColor=c_primary
    )

    story = []

    # ==================== PAGE 1: TITLE BANNER & SCENARIO CONTEXT ====================
    banner_data = [
        [
            Paragraph("<b>REPUBLIC OF THE PHILIPPINES • DEPARTMENT OF EDUCATION COMPLIANT</b><br/>"
                      "<b>UNIVERSITY OF CEBU SYSTEM — GUIDANCE & CHILD PROTECTION NETWORK</b>",
                      ParagraphStyle('BannerL', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=7.5, leading=9.5, textColor=colors.HexColor("#0369A1"))),
            Paragraph("<b>REAL-WORLD CASE STUDY & PROCESS WALKTHROUGH</b><br/>DEPED ORDER NO. 40 & RA 10627 IN PRACTICE",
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

    story.append(Paragraph("How BraveSpace AI Operates in Real Life: A Complete Scenario", title_style))
    story.append(Spacer(1, 2))
    story.append(Paragraph("Tracing a Critical Incident at University of Cebu from Anonymous Student Intake to Restorative Healing and Official DepEd Compliance", sub_style))
    story.append(Spacer(1, 4))
    story.append(HRFlowable(width="100%", thickness=1.2, color=c_secondary, spaceAfter=6))

    # Executive Overview
    overview_text = (
        "<b>Why Traditional School Reporting Fails in Real Life:</b> In traditional Philippine high schools, victims of bullying "
        "rarely speak up. A student who visits the guidance office in person is immediately seen by peers and branded a 'snitch' (<i>sumbungero</i>). "
        "Fear of retaliatory beatings outside the school gates or cyber humiliation often paralyzes victims. "
        "Furthermore, traditional administrative responses are purely punitive (suspension/expulsion), which isolates the offender, "
        "fails to address the emotional harm, and frequently escalates hostility once the suspension ends.<br/><br/>"
        "<b>The BraveSpace AI Solution in Action:</b> This document walks through a <b>realistic, comprehensive 19-day scenario</b> "
        "at the <b>University of Cebu (UC Main Campus)</b>. It illustrates exactly how a Grade 11 student, a Child Protection Committee counselor, "
        "and a school administrator utilize BraveSpace AI's 6 modules to navigate a high-risk bullying incident safely, legally, and restoratively."
    )
    t_overview = Table([[Paragraph(overview_text, body_style)]], colWidths=[540])
    t_overview.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
        ('BOX', (0,0), (-1,-1), 0.75, c_border),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_overview)
    story.append(Spacer(1, 6))

    # ==================== DRAMATIS PERSONAE (CAST) ====================
    story.append(Paragraph("1. The Case Study: Dramatis Personae (Cast of Characters)", h1_style))
    story.append(Paragraph("The real-life simulation involves key stakeholders in a Philippine educational setting:", body_style))
    story.append(Spacer(1, 2))

    cast_data = [
        [
            Paragraph("Character / Stakeholder", th_style),
            Paragraph("Role & Campus Unit", th_style),
            Paragraph("Context, Background & Vulnerabilities", th_style)
        ],
        [
            Paragraph("<b>'Juan' (Whistleblower)</b>", td_bold),
            Paragraph("Grade 11 STEM Student<br/>UC Main Campus (K-12)", td_style),
            Paragraph("Quiet, academically conscientious student. Targeted after refusing to let classmates copy his chemistry laboratory outputs. Terrified of physical assault and online humiliation; unwilling to report in person due to fear of social ostracism.", td_style)
        ],
        [
            Paragraph("<b>'Mark' & 'Leo' (Respondents)</b>", td_bold),
            Paragraph("Grade 11 Students<br/>UC Main Campus (K-12)", td_style),
            Paragraph("Popular student athletes who created a private Facebook Messenger group chat, posted altered derogatory photos of Juan, and verbally threatened him near the campus canteen.", td_style)
        ],
        [
            Paragraph("<b>Maria Corazon Dela Cruz, RGC</b>", td_bold),
            Paragraph("Registered Guidance Counselor<br/>Child Protection Committee (CPC) Desk", td_style),
            Paragraph("Licensed Philippine counselor mandated under RA 10627 and DepEd Order No. 40 to investigate grievances, facilitate restorative justice reconciliation, and protect child welfare.", td_style)
        ],
        [
            Paragraph("<b>Dr. Alicia Santos</b>", td_bold),
            Paragraph("School Principal & System Admin<br/>University of Cebu Executive Console", td_style),
            Paragraph("Head of the school Child Protection Committee responsible for institutional safety compliance, DepEd Division Office reporting, and oversight of campus anti-bullying policies.", td_style)
        ],
        [
            Paragraph("<b>Parents / Legal Guardians</b>", td_bold),
            Paragraph("Family Representatives", td_style),
            Paragraph("Mandated under DepEd Order No. 40, s. 2012 to participate in restorative peace circle dialogues and behavioral repair agreement compacts.", td_style)
        ]
    ]

    t_cast = Table(cast_data, colWidths=[120, 130, 290])
    t_cast.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_secondary),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('PADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_cast)
    story.append(Spacer(1, 6))

    # ==================== SUMMARY TIMELINE TABLE ====================
    story.append(Paragraph("2. Real-World Master Process Timeline (Days 1 to 19)", h1_style))
    story.append(Paragraph("The incident progresses through 8 structured real-world operational phases:", body_style))
    story.append(Spacer(1, 2))

    timeline_data = [
        [
            Paragraph("Timeline / Date", th_style),
            Paragraph("Platform Module", th_style),
            Paragraph("Real-World Event / Action", th_style),
            Paragraph("System Automation & Legal Mechanism", th_style)
        ],
        [
            Paragraph("<b>Day 1 • 10:15 AM</b>", td_bold),
            Paragraph("<b>Module 1</b><br/>Anonymous Intake", td_style),
            Paragraph("Juan hides in the campus library. Using his smartphone, he submits a report via BraveSpace AI with screenshots.", td_style),
            Paragraph("Pillow engine strips EXIF/GPS/device metadata. Issues encrypted token `BSA-2026-X8K92`. Zero IP logged.", td_style)
        ],
        [
            Paragraph("<b>Day 1 • 10:16 AM</b>", td_bold),
            Paragraph("<b>Module 2</b><br/>AI Triage Engine", td_style),
            Paragraph("System detects threat language ('papatayin', 'suntukin') and Messenger screenshots.", td_style),
            Paragraph("Calculates Threat Index of <b>88/100 (Critical)</b>. Classifies under RA 10627 Sec. 2d & 2a. Auto-routes to K-12 CPC Desk.", td_style)
        ],
        [
            Paragraph("<b>Day 1 • 10:20 AM</b>", td_bold),
            Paragraph("<b>Module 3</b><br/>Case Docket & Chat", td_style),
            Paragraph("Counselor Maria receives pulsating crimson alert. Reviews narrative and opens 2-way anonymous chat.", td_style),
            Paragraph("Maria sends safety reassurance to token `BSA-2026-X8K92`. Juan reads it on his phone and agrees to a private intake.", td_style)
        ],
        [
            Paragraph("<b>Day 2 • 9:30 AM</b>", td_bold),
            Paragraph("<b>Module 4.1</b><br/>Pre-Conference", td_style),
            Paragraph("Separate, confidential preliminary assessments with Juan and respondents (Mark & Leo).", td_style),
            Paragraph("Maria evaluates psychological readiness (4/5) and accountability remorse (4/5). System grants <b>'RJ CLEARED'</b> safety gate.", td_style)
        ],
        [
            Paragraph("<b>Day 3 • 2:00 PM</b>", td_bold),
            Paragraph("<b>Module 4.2 & 4.3</b><br/>Peace Circle", td_style),
            Paragraph("Facilitated 45-minute mediation circle at Guidance Office with parents and CPC focal person present.", td_style),
            Paragraph("Dialogue fosters empathy. Mark and Leo deliver written and verbal apologies. Maria logs <b>'CONSENSUS_REACHED'</b>.", td_style)
        ],
        [
            Paragraph("<b>Days 4–17</b>", td_bold),
            Paragraph("<b>Module 4.4</b><br/>Repair Compact", td_style),
            Paragraph("14-day restorative monitoring: 10h library assistance, deletion of group chats, bi-weekly check-ins.", td_style),
            Paragraph("Counselor logs observation notes in digital ledger. Agreement status advances to <b>'FULFILLED'</b>.", td_style)
        ],
        [
            Paragraph("<b>Day 18 • 11:00 AM</b>", td_bold),
            Paragraph("<b>Module 4.5</b><br/>Case Closure", td_style),
            Paragraph("Formal case closure meeting confirming 100% compliance, zero retaliation, and restored peer safety.", td_style),
            Paragraph("Step-enforced closure validation verifies all prior milestones. Docket status locked as <b>'RESOLVED'</b>.", td_style)
        ],
        [
            Paragraph("<b>Day 19 • 3:00 PM</b>", td_bold),
            Paragraph("<b>Module 5 & 6</b><br/>DepEd Compliance", td_style),
            Paragraph("Principal Dr. Santos compiles official compliance records for DepEd Cebu City Division Office audit.", td_style),
            Paragraph("ReportLab engine exports Official DepEd RA 10627 CPC Incident Complaint PDF with formal signature blocks.", td_style)
        ]
    ]

    t_timeline = Table(timeline_data, colWidths=[75, 85, 190, 190])
    t_timeline.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_secondary),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('PADDING', (0,0), (-1,-1), 3.5),
    ]))
    story.append(t_timeline)

    story.append(PageBreak())

    # ==================== PAGE 2: IN-DEPTH PHASE-BY-PHASE WALKTHROUGH ====================
    story.append(Paragraph("3. Detailed Phase-by-Phase Real-World Operation", h1_style))
    story.append(Paragraph("Below is the comprehensive operational account of how human actions and software mechanisms collaborate:", body_style))
    story.append(Spacer(1, 4))

    # Phase 1
    story.append(Paragraph("Phase 1: The Incident & Safe Whistleblower Intake (Day 1 • 10:15 AM)", h2_style))
    p1_desc = (
        "<b>The Real-Life Reality:</b> During morning break, Grade 11 student Juan is cornered near the 3rd-floor science building "
        "by classmates Mark and Leo. They demand his chemistry laboratory calculations. When Juan refuses, Leo shoves him against the lockers, "
        "and Mark warns: <i>'Papatayin ka namin pag nagsumbong ka, suntukin ka namin pag labas sa gate.'</i> "
        "Later, Mark creates an altered, defamatory meme of Juan and posts it in a 40-member Messenger group chat.<br/><br/>"
        "<b>How Juan Navigates BraveSpace AI:</b> Shaken and trembling, Juan retreats to an isolated desk in the university library. "
        "He connects his smartphone to campus Wi-Fi and navigates to <b>`http://localhost:5173`</b>. "
        "He sees the reassurance banner: <i>'Zero login, zero registration, zero tracking footprint.'</i><br/>"
        "• <b>Step 1 (Campus & Unit):</b> Juan selects <b>'University of Cebu Main Campus'</b> and chooses <b>'DepEd K-12 Basic Education'</b>.<br/>"
        "• <b>Step 2 (Typology):</b> He selects <b>'Cyberbullying'</b> and <b>'Physical Abuse'</b>, specifies location as <b>'Hallway / Online'</b>, and tags frequency as <b>'A few times'</b>.<br/>"
        "• <b>Step 3 (AI-Guided Interview):</b> Panicked and unsure how to format a formal complaint, Juan clicks <b>'Use AI-Guided Interview (Trauma-Informed)'</b>. "
        "He answers the 5 empathetic reflection prompts. The system dynamically organizes his statements into a structured case brief.<br/>"
        "• <b>Step 4 (Evidence Attachment):</b> Juan uploads a screenshot of the threatening Messenger chat.<br/>"
        "• <b>Cryptographic EXIF Purge:</b> In the background, Pillow (PIL) extracts the raw image pixels, purges his iPhone camera serial number, "
        "deletes his precise GPS latitude/longitude coordinates (which would have revealed he was sitting in the library), and re-encodes a clean WebP file.<br/>"
        "• <b>Token Issuance:</b> Juan clicks submit and is issued tracking token <b>`BSA-2026-X8K92`</b>. He copies it into his phone notes."
    )
    story.append(Paragraph(p1_desc, body_style))
    story.append(Spacer(1, 4))

    # Phase 2
    story.append(Paragraph("Phase 2: Automated AI Triage & Departmental Routing (Day 1 • 10:16 AM)", h2_style))
    p2_desc = (
        "<b>The Automated Backend Assessment:</b> The instant Juan's report arrives at `POST /api/v1/reports`, the AI Triage engine executes:<br/>"
        "• <b>Threat Scoring Calculation:</b> Baseline (30) + Frequency 'A few times' (+15) + Location 'Hallway/Online' (+5) + "
        "Critical Keyword Match <i>'papatayin'</i> (+35) + High Keyword Match <i>'suntukin'</i> (+20) + Evidence attached (+5) = <b>88/100 (Critical Tier)</b>.<br/>"
        "• <b>Legal Typology Classification:</b> Classified under <b>RA 10627 Sec. 2d (Cyberbullying)</b> and <b>Sec. 2a (Physical Bullying)</b> with 94% model confidence.<br/>"
        "• <b>Automated Departmental Routing:</b> Evaluates educational level as `K12_BasicEd`. Routes the docket directly to "
        "the designated Child Protection Committee (CPC) Guidance Counselor, <b>Maria Corazon Dela Cruz, RGC</b>.<br/>"
        "• <b>Initial System Message:</b> Initializes a secure 2-way anonymous chat channel and logs an audit event."
    )
    story.append(Paragraph(p2_desc, body_style))
    story.append(Spacer(1, 4))

    # Phase 3
    story.append(Paragraph("Phase 3: Real-Time Counselor Alert & Confidential De-escalation (Day 1 • 10:20 AM)", h2_style))
    p3_desc = (
        "<b>Counselor Action:</b> Counselor Maria logs into her portal (`counselor.k12@bravespace.edu`). "
        "Immediately, her screen flashes a pulsating crimson notification banner: <i>'REAL-TIME ALERT (MODULE 3.6): Incoming High-Priority Incident: BSA-2026-X8K92 (Threat Index: 88/100)'</i>. "
        "Recognizing the critical life/safety keywords (death threat), Maria immediately opens the dossier.<br/><br/>"
        "<b>Establishing Secure Contact:</b> Maria does not know Juan's real name, but she uses the <b>2-Way Anonymous Counselor Chat</b> inside the modal: "
        "<i>'Hello. Your report has been received and prioritized. Your safety is our absolute focus. A campus safety marshal has already been stationed at the 3rd-floor hallway and near the Main Gate for your protection. If you are comfortable, please visit Guidance Room 204 during your 11:30 AM lunch period. You will not be identified to anyone.'</i><br/>"
        "Juan checks `http://localhost:5173` $\\rightarrow$ <b>'Track Case Token'</b> on his phone, reads Maria's message, and feels safe enough to visit her privately."
    )
    story.append(Paragraph(p3_desc, body_style))
    story.append(Spacer(1, 4))

    # Phase 4
    story.append(Paragraph("Phase 4: Restorative Pre-Conference Screening (Day 2 • 9:30 AM)", h2_style))
    p4_desc = (
        "<b>Separate Preliminary Intakes:</b> Under DepEd Order No. 40, a restorative conference must NEVER be conducted blindly. "
        "Counselor Maria conducts two separate preliminary safety assessments:<br/>"
        "1. <b>Interview with Juan:</b> Maria confirms Juan's emotional state. Juan does not want his bullies expelled (which would make him feel guilty and target him for revenge); "
        "he simply wants the threats to stop, the meme deleted, and an honest apology. Maria rates <b>Victim Readiness as 4/5</b>.<br/>"
        "2. <b>Interview with Mark & Leo:</b> Maria summons the boys individually with their class adviser. Confronted with the sanitized screenshots, "
        "the respondents break down in tears, expressing remorse and explaining that exam stress had led to poor judgment. They realize that under RA 10627, "
        "death threats and cyber harassment are serious legal violations. Maria rates <b>Offender Accountability as 4/5</b>.<br/>"
        "3. <b>Safety Gate Evaluation:</b> In <b>Tab 2 (Pre-Conference)</b> of BraveSpace AI, Maria toggles <b>Power Imbalance Safe: YES</b> "
        "(no weapons, no physical injuries) and <b>Voluntary Consent: YES</b>. The system confirms: <b>'RJ CLEARED'</b>."
    )
    story.append(Paragraph(p4_desc, body_style))
    story.append(Spacer(1, 4))

    # Phase 5
    story.append(Paragraph("Phase 5: Facilitated Peace Circle Mediation Conference (Day 3 • 2:00 PM)", h2_style))
    p5_desc = (
        "<b>The Restorative Peace Circle:</b> Maria schedules the conference via <b>Tab 3 (Peace Circle)</b>. "
        "Held in the UC Guidance Conference Room with Juan, Mark, Leo, their mothers, and the CPC focal person present.<br/>"
        "• <b>Structured Dialogue:</b> Maria facilitates using restorative questions: <i>'What happened?'</i>, <i>'What were you thinking at the time?'</i>, "
        "and <i>'What harm has been caused?'</i><br/>"
        "• <b>Emotional Empathy Breakthrough:</b> Juan explains how terrified he was to walk home and how humiliated he felt about the group chat meme. "
        "Hearing his pain directly, Mark's mother breaks into tears and apologizes to Juan's family. Mark and Leo express deep remorse and hand Juan handwritten letters of apology.<br/>"
        "• <b>Mutual Respect Pact:</b> The parties agree on clear boundaries: zero contact in group chats, deletion of all altered media, and respectful peer space in classrooms.<br/>"
        "• <b>Logging in the System:</b> Maria records the session outcome as <b>'CONSENSUS_REACHED'</b> in BraveSpace AI."
    )
    story.append(Paragraph(p5_desc, body_style))

    story.append(PageBreak())

    # ==================== PAGE 3: MONITORING, CLOSURE & COMPLIANCE ====================
    # Phase 6
    story.append(Paragraph("Phase 6: Behavioral Repair Compact & 14-Day Monitoring (Days 4 to 17)", h2_style))
    p6_desc = (
        "<b>Digital Restitution Agreement:</b> In <b>Tab 4 (Repair Compact)</b>, Maria formulates the binding behavioral compact:<br/>"
        "• <b>Offender Commitments:</b> (1) Complete deletion of the group chat and public apology within the section. (2) Respect personal and physical space in all school areas.<br/>"
        "• <b>Repair Actions:</b> Complete 10 hours of restorative community service assisting the campus head librarian with textbook categorization.<br/>"
        "• <b>Monitoring Frequency:</b> Bi-weekly check-ins with guidance counselors.<br/>"
        "• <b>Active Tracking:</b> On Day 7 and Day 14, Maria logs structured observation notes in BraveSpace AI: <i>'[2026-10-07] Check-in 1: Juan reports zero harassment. Mark and Leo completed 5 hours of library service.'</i> "
        "By Day 17, all 10 hours are completed, and peer dynamics are restored. Compliance status is updated to <b>'FULFILLED'</b>."
    )
    story.append(Paragraph(p6_desc, body_style))
    story.append(Spacer(1, 4))

    # Phase 7
    story.append(Paragraph("Phase 7: Step-Enforced Case Closure (Day 18 • 11:00 AM)", h2_style))
    p7_desc = (
        "<b>Formal Resolution:</b> On Day 18, Maria convenes a brief closure check-in with Juan. Juan confirms he feels completely safe, "
        "is back on track with his chemistry projects, and has experienced no further intimidation.<br/>"
        "• <b>Enforcing Pipeline Integrity:</b> Maria opens <b>Tab 7 (Closure Protocol)</b>. If Maria had attempted to close this case on Day 1 "
        "without pre-conference screenings or signed agreements, the backend would have blocked her (`HTTP 400 Bad Request: Pre-Conference required`).<br/>"
        "• <b>Final Sign-Off:</b> Because all restorative milestones are verified, the system accepts Maria's closure narrative and sets the case status to <b>'RESOLVED'</b>."
    )
    story.append(Paragraph(p7_desc, body_style))
    story.append(Spacer(1, 4))

    # Phase 8
    story.append(Paragraph("Phase 8: Official DepEd Compliance PDF Generation (Day 19 • 3:00 PM)", h2_style))
    p8_desc = (
        "<b>Executive Compliance Audit:</b> School Principal Dr. Alicia Santos logs into the Administrator Portal (`admin@bravespace.edu`). "
        "Preparing for the quarterly DepEd Cebu City Division Office Child Protection audit, Dr. Santos opens the <b>Compliance Report Generator</b>.<br/>"
        "• <b>Generating the Audit Document:</b> She selects <b>'DepEd RA 10627 Official PDF'</b>, picks campus <b>'University of Cebu Main'</b>, "
        "and selects reporting period <b>'SY 2025-2026 Quarter 1'</b>.<br/>"
        "• <b>ReportLab Output:</b> Within 2 seconds, the system compiles an official, formatted multi-page PDF containing: the anonymous token intake, "
        "legal classification under RA 10627 Sec. 2d/2a, threat assessment metrics, peace circle outcome notes, signed behavioral repair terms, and formal signature lines "
        "for the CPC Focal Person and School Principal.<br/>"
        "• <b>Permanent Institutional Archive:</b> The PDF is archived in the compliance vault, fully satisfying DepEd Order No. 40, s. 2012 regulatory mandates."
    )
    story.append(Paragraph(p8_desc, body_style))
    story.append(Spacer(1, 6))

    # ==================== RESTORATIVE VS PUNITIVE COMPARISON ====================
    story.append(Paragraph("4. Real-World Comparison: Restorative Justice vs. Traditional Punitive Model", h1_style))
    story.append(Paragraph("Why the BraveSpace AI approach succeeds where traditional school disciplinary procedures fail:", body_style))
    story.append(Spacer(1, 2))

    comparison_data = [
        [
            Paragraph("Operational Metric", th_style),
            Paragraph("Traditional Disciplinary Process (Paper / Punitive)", th_style),
            Paragraph("BraveSpace AI Restorative Framework (Digital / Healing)", th_style)
        ],
        [
            Paragraph("<b>Reporting Barrier</b>", td_bold),
            Paragraph("Student must visit the principal/guidance office in person. High visibility exposes victim to being labeled a 'snitch' (<i>sumbungero</i>).", td_style),
            Paragraph("<b>100% Anonymous Token Intake:</b> Zero logins, zero IP tracking, and automatic EXIF metadata purging from digital screenshots.", td_style)
        ],
        [
            Paragraph("<b>Intake Velocity & Triage</b>", td_bold),
            Paragraph("Paper forms sit in inboxes for days or weeks. Urgent death threats are missed until physical violence erupts.", td_style),
            Paragraph("<b>Sub-second NLP Triage:</b> Automated 0–100 threat score calculation. Flashes immediate crimson alert banners (<2h response SLA) for Critical risks.", td_style)
        ],
        [
            Paragraph("<b>Intervention Philosophy</b>", td_bold),
            Paragraph("Purely retributive: 3 to 5-day suspension. Offender sits at home harboring resentment; returns to school with intensified hatred toward victim.", td_style),
            Paragraph("<b>Facilitated Peace Circles:</b> Structured guided dialogue where offenders hear emotional impact, acknowledge harm, and sign restitution compacts.", td_style)
        ],
        [
            Paragraph("<b>Behavioral Repair</b>", td_bold),
            Paragraph("No positive restitution. No monitoring of victim safety after the suspension ends.", td_style),
            Paragraph("<b>Behavioral Repair Compact:</b> Monitored community service (e.g. 10 hours library support) and bi-weekly observation check-in logs.", td_style)
        ],
        [
            Paragraph("<b>DepEd Audit Readiness</b>", td_bold),
            Paragraph("Manual, frantic compilation of paper incident logs before DepEd Division Office inspections. Frequent missing records.", td_style),
            Paragraph("<b>1-Click Compliance PDF:</b> Instant ReportLab generation of official DepEd Order No. 40 CPC complaint registries with signature blocks.", td_style)
        ]
    ]

    t_comp = Table(comparison_data, colWidths=[100, 220, 220])
    t_comp.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), c_secondary),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('GRID', (0,0), (-1,-1), 0.5, c_border),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('PADDING', (0,0), (-1,-1), 3.5),
    ]))
    story.append(t_comp)
    story.append(Spacer(1, 6))

    # ==================== CONCLUSION & TAKEAWAY ====================
    conclusion_p = Paragraph(
        "<b>Real-World Conclusion:</b> In real life, student safety hinges not just on software algorithms, but on the trust students have "
        "that reporting will not endanger them, and the confidence educators have that disciplinary interventions will build peace rather than escalate conflict. "
        "By fusing <b>cryptographic anonymity, automated threat intelligence, digital restorative justice workflows, and official DepEd compliance</b>, "
        "BraveSpace AI bridges the historic divide between institutional mandates and human healing across the University of Cebu system.",
        body_bold
    )
    t_concl = Table([[conclusion_p]], colWidths=[540])
    t_concl.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F0FDF4")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#86EFAC")),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_concl)

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Successfully generated scenario PDF: {filename}")

if __name__ == "__main__":
    out_pdf = "BraveSpace_AI_Real_Life_Scenario_and_Operational_Workflow.pdf"
    build_scenario_pdf(out_pdf)
