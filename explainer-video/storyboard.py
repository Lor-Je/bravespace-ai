"""
BraveSpace AI Explainer Video Storyboard
Defines the 9 narrative scenes, voiceover scripts, on-screen captions, and pacing.
"""

FPS = 30
WIDTH = 1920
HEIGHT = 1080
VOICE_NAME = "en-US-AndrewMultilingualNeural"
VOICE_RATE = "+4%"

SCENES = [
    {
        "id": "intro",
        "step": "01 / 09",
        "label": "THE CHALLENGE",
        "title": "Silent Suffering in Philippine Schools",
        "narration": (
            "In Philippine schools, victims of bullying often suffer in silence—afraid of retaliation "
            "or being labeled a snitch. Introducing BraveSpace AI: an anonymous reporting and restorative "
            "justice platform engineered for the University of Cebu."
        ),
        "caption": "Breaking the silence: Safe, zero-data bullying intake & restorative justice for the University of Cebu.",
        "pad_before": 0.4,
        "pad_after": 0.6,
    },
    {
        "id": "intake",
        "step": "02 / 09",
        "label": "ZERO-DATA INTAKE & DETERRENCE",
        "title": "Anonymous Reporting Without Retaliation",
        "narration": (
            "Students report safely without logging in, tracking IPs, or exposing their identity. "
            "A trauma-informed AI-guided interview structures their narrative, Pillow strips all GPS and "
            "device metadata, and a strict statutory warning deters fake reports under Philippine law."
        ),
        "caption": "Zero-login intake • AI-guided reflection • Pillow EXIF scrubbing • Legal penalty deterrent modal",
        "pad_before": 0.35,
        "pad_after": 0.55,
    },
    {
        "id": "triage",
        "step": "03 / 09",
        "label": "MULTIMODAL AI TRIAGE",
        "title": "Dual-Score Threat & Credibility Engine",
        "narration": (
            "Every report passes through our dual-engine AI triage. Google Gemini Vision and bilingual "
            "Tagalog-Cebuano heuristics calculate a Threat Score and an AI Credibility Index, "
            "classifying cases under RA 10627 and RA 11313."
        ),
        "caption": "Gemini Vision + Cebuano/Tagalog NLP • Threat Index & Credibility Score • RA 10627 legal mapping",
        "pad_before": 0.35,
        "pad_after": 0.55,
    },
    {
        "id": "forensics",
        "step": "04 / 09",
        "label": "3-LAYER VISUAL FORENSICS",
        "title": "Stopping Fabricated Evidence & Stock Photos",
        "narration": (
            "To stop fabricated evidence, our 3-layer forensics engine scans attachments for stock photo "
            "watermarks, meme fonts, and fake chat generator artifacts, paired with one-click Google Lens "
            "reverse image search."
        ),
        "caption": "3-Layer Visual Forensics: Gemini watermark scan • Stock dimension profiling • 1-Click Google Lens search",
        "pad_before": 0.35,
        "pad_after": 0.55,
    },
    {
        "id": "quarantine",
        "step": "05 / 09",
        "label": "AI SPAM QUARANTINE",
        "title": "Shielding Guidance Counselors From Trolls",
        "narration": (
            "What if pranksters flood the system? Submissions below 30 percent credibility are automatically "
            "routed to the AI Spam Quarantine tab—keeping counselors focused on real victims while preserving "
            "an immutable DepEd audit trail."
        ),
        "caption": "Auto-Quarantine isolates <30% spam • 1-Click Dismiss or Restore • Compliant with DepEd Order 40",
        "pad_before": 0.35,
        "pad_after": 0.55,
    },
    {
        "id": "jurisdiction",
        "step": "06 / 09",
        "label": "STATUTORY JURISDICTION",
        "title": "Role-Scoped Desks & Prioritized AI Guidance",
        "narration": (
            "Role-based access keeps Basic Education cases strictly with DepEd Child Protection counselors "
            "and College cases with Student Affairs. Inside each dossier, prioritized AI Guidance "
            "recommendations appear right at the top."
        ),
        "caption": "Strict K-12 CPC vs College OSA isolation • Emphasized AI Guidance & intake directives",
        "pad_before": 0.35,
        "pad_after": 0.55,
    },
    {
        "id": "disclosure",
        "step": "07 / 09",
        "label": "TRAUMA-INFORMED DISCLOSURE",
        "title": "Voluntary Identity Reveal When Ready",
        "narration": (
            "Victims communicate safely through an encrypted two-way channel. Only when ready can they "
            "click Reveal Identity and select a discreet call-slip protocol—so peers never suspect who reported."
        ),
        "caption": "Encrypted 2-way chat • Voluntary 'Reveal Identity' button • Discreet Call-Slip anti-retaliation",
        "pad_before": 0.35,
        "pad_after": 0.55,
    },
    {
        "id": "restorative",
        "step": "08 / 09",
        "label": "RESTORATIVE JUSTICE & COMPLIANCE",
        "title": "From Conflict to Verified Healing & DepEd PDFs",
        "narration": (
            "Instead of punitive suspensions that spark retaliation, BraveSpace guides counselors through "
            "Pre-Conferences, Peace Circles, and Behavioral Repair Compacts—generating official DepEd "
            "compliance PDFs and real-time analytics in one click."
        ),
        "caption": "4-Stage Restorative Pipeline • ReportLab DepEd RA 10627 PDF export • Executive telemetry",
        "pad_before": 0.35,
        "pad_after": 0.55,
    },
    {
        "id": "outro",
        "step": "09 / 09",
        "label": "SAFER CAMPUSES",
        "title": "BraveSpace AI • University of Cebu",
        "narration": (
            "BraveSpace AI. Empowering victims, shielding guidance counselors, and transforming school "
            "conflict into verified healing across the University of Cebu."
        ),
        "caption": "BraveSpace AI • Compliant with DepEd Order 40, RA 10627, RA 11313 & RA 10173",
        "pad_before": 0.35,
        "pad_after": 1.2,
    },
]
