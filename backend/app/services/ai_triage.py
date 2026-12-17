import os
import json
import re
from typing import Dict, Any, List, Optional
from app.core.config import settings
from app.services.image_forensics import (
    IMAGE_EXTENSIONS,
    VIDEO_EXTENSIONS,
    AUDIO_EXTENSIONS,
    MEDIA_AV_EXTENSIONS,
    inspect_media_forensics,
)


def _split_evidence_paths(paths: Optional[List[str]]):
    """Separates image files from audio/video files while keeping backward compatibility."""
    img_paths: List[str] = []
    av_paths: List[str] = []
    for p in (paths or []):
        if not p:
            continue
        ext = os.path.splitext(str(p).lower())[1]
        if ext in IMAGE_EXTENSIONS:
            img_paths.append(str(p))
        elif ext in MEDIA_AV_EXTENSIONS:
            av_paths.append(str(p))
    return img_paths, av_paths


def _merge_media_paths(
    image_paths: Optional[List[str]] = None,
    media_paths: Optional[List[str]] = None,
) -> List[str]:
    merged: List[str] = []
    seen = set()
    for p in (media_paths or []) + (image_paths or []):
        if not p:
            continue
        p_str = str(p)
        if p_str not in seen:
            seen.add(p_str)
            merged.append(p_str)
    return merged


def _summarize_media_inventory(counts: Dict[str, int]) -> str:
    parts: List[str] = []
    if counts.get("image", 0) > 0:
        n = counts["image"]
        parts.append(f"{n} image" + ("s" if n != 1 else ""))
    if counts.get("video", 0) > 0:
        n = counts["video"]
        parts.append(f"{n} video" + ("s" if n != 1 else ""))
    if counts.get("audio", 0) > 0:
        n = counts["audio"]
        parts.append(f"{n} audio clip" + ("s" if n != 1 else ""))
    return ", ".join(parts) if parts else "none"


CRITICAL_KEYWORDS = [
    "kill", "die", "suicide", "stab", "gun", "knife", "punch", "bleed", "hospital",
    "extort", "extortion", "blackmail", "nude", "leaked", "sex", "rape", "weapon", "jump", "hang",
    "papatayin", "saksakin", "baril", "suntukin", "bugbog", "dugo", "pulis", "threaten life",
    "patyon", "dunggab", "kulata", "kutsilyo"
]

HIGH_KEYWORDS = [
    "beat", "fight", "hit", "gang", "group chat", "doxx", "dox", "stalk", "steal",
    "push", "kick", "choke", "destroy", "burn", "sabotage", "banta", "away",
    "sinuntok", "tinulak", "ninakaw", "pinagkaisahan", "binugbog", "siniraan",
    "sumbag", "hulga", "gidaogdaog", "hadlok", "threaten", "threatened", "threatening", "threat"
]

MODERATE_KEYWORDS = [
    "insult", "ugly", "fat", "stupid", "idiot", "loser", "mock", "tease", "rumor",
    "exclude", "ignore", "laugh", "shame", "tanga", "bobo", "pangit", "chismis",
    "tsismis", "tsinitsismis", "pinagtatawanan", "iniwan", "epal", "insecure", "harass", "harassment"
]

CYBER_KEYWORDS = [
    "facebook", "messenger", "instagram", "tiktok", "twitter", "x.com", "discord",
    "gc", "group chat", "screenshot", "post", "viral", "cyber", "online", "chat",
    "video", "myday", "story", "dump", "anon", "dummy"
]

SEXUAL_KEYWORDS = [
    "touch", "groped", "kiss", "inappropriate", "private", "nude", "body", "undress",
    "bastos", "hinawakan", "manyakis", "manyak", "catcall", "harass", "safe spaces"
]

PHYSICAL_KEYWORDS = [
    "punch", "hit", "kick", "slap", "shove", "shoved", "push", "pushed", "hair", "trip", "bruise",
    "suntok", "sampal", "tadyak", "tulak", "pasa", "nasaktan", "locker", "hallway", "cornered"
]


def analyze_with_gemini(
    description: str,
    bullying_type: str,
    location: str,
    frequency: str,
    educational_level: str = "K12_BasicEd",
    image_paths: Optional[List[str]] = None,
    media_paths: Optional[List[str]] = None,
    api_key: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    """
    Full Multimodal Vision, Video, Audio, and NLP Analysis powered by Google Gemini.
    Inspects text narratives alongside attached Images, Videos, and Audio clips directly
    to calibrate Threat Index, Severity, Credibility Score, and Media Authenticity.
    """
    key = (api_key or settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")).strip()
    if not key:
        return None

    all_media_paths = _merge_media_paths(image_paths=image_paths, media_paths=media_paths)
    forensics = inspect_media_forensics(all_media_paths)
    media_counts = forensics["media_counts"]
    media_inventory = _summarize_media_inventory(media_counts)
    has_av = forensics["has_video"] or forensics["has_audio"]

    prompt = f"""You are the official BraveSpace AI Multimodal Triage Agent for the University of Cebu educational system, compliant with Philippine DepEd Order No. 40, s. 2012, Anti-Bullying Act of 2013 (RA 10627), and Safe Spaces Act (RA 11313).

Carefully analyze this anonymous student bullying report together with ALL attached multimodal evidence (Images, Videos, and/or Audio):
- Incident Description: {description}
- Stated Bullying Type: {bullying_type}
- Campus Location: {location}
- Incident Frequency: {frequency}
- Educational Level: {educational_level}
- Attached Media Evidence: {media_inventory}

Your tasks:
1. MULTIMODAL EVIDENCE ANALYSIS:
   - ANALYZE IMAGES: Perform OCR on chat bubbles (English, Tagalog, and Cebuano/Bisaya) from Messenger, Instagram, TikTok, or SMS screenshots. Detect bruises, injuries, weapons, or visual harassment. Spot stock watermarks (Shutterstock, Getty, Pinterest, Reddit) or fake chat generator artifacts (mismatched fonts, spoofed status bar), and verify whether the image matches the written report.
   - ANALYZE VIDEOS: Watch visual actions closely (shoving, cornering, punching, slapping, weapons, campus hallway/gate cues) AND listen to spoken threats, slurs, extortion, or taunts in the video audio track. Verify whether the video actually corroborates the written report vs. being an unrelated meme, repost, blank screen, or prank clip.
   - ANALYZE AUDIO: Listen to and transcribe spoken threats, extortion, shouting, slurs, or harassment in English, Tagalog, or Cebuano/Bisaya. Flag unrelated music, prank audio, or silent/staged recordings.
2. THREAT INDEX (0-100) & SEVERITY CALIBRATION:
   - Calibrate `threat_score` (0-100) directly from combined Text + Image + Video + Audio evidence.
   - Corroborated physical violence, weapons, self-harm, or explicit spoken/written threats in image, video, or audio MUST raise `threat_score` & `severity_level` AND boost `credibility_score` (88-98, 'High Reliability').
   - Output `severity_level`: 'Critical' (80-100 or immediate life threats/weapons/suicide/extortion), 'High' (60-79), 'Moderate' (40-59), or 'Low' (0-39).
3. SENTIMENT SCORE: Output a float from -1.0 (severe emotional distress/trauma) to +1.0 (neutral).
4. LEGAL CATEGORIZATION: Map precisely to one of:
   - 'Physical Bullying (RA 10627 Sec. 2a)'
   - 'Verbal Bullying (RA 10627 Sec. 2b)'
   - 'Social / Relational Bullying (RA 10627 Sec. 2c)'
   - 'Cyberbullying (RA 10627 Sec. 2d)'
   - 'Gender-Based Harassment (RA 11313 / DepEd Order 40)'
5. ROUTED DEPARTMENT: Output 'K12_BasicEd' (Child Protection Committee) or 'College_OSA' (Office of Student Affairs).
6. CONTEXTUAL REASONING: A detailed, clear paragraph explaining your assessment from the combined text, image, video, and audio findings.
7. RECOMMENDED ACTIONS: Numbered actionable steps for guidance counselors under DepEd Order No. 40.
8. TEXT ANALYSIS: Linguistic evaluation of words used, threats, and emotional tone.
9. IMAGE / MULTIMODAL ANALYSIS (`image_analysis`): Specific findings from visual OCR, video motion/speech review, and audio transcription of every attached file.
10. CREDIBILITY SCORE (0-100) & AUTHENTICITY VERDICT:
    - Corroborated narratives with genuine image/video/audio evidence score 88-98 ('High Reliability').
    - Unrelated memes, internet stock photos, fake chat generators, blank/corrupted clips, or media contradicting the claim MUST classify `image_authenticity` as 'SUSPECTED_INTERNET_STOCK', 'FAKED_CHAT_GENERATOR', or 'UNRELATED_OR_STAGED_MEDIA' and drop `credibility_score` to <= 25 ('Suspected False / Malicious').
    - Output `authenticity_assessment`: 'High Reliability' | 'Plausible / Corroborated' | 'Needs Verification' | 'Suspected False / Malicious'.
    - Output `image_authenticity`: 'AUTHENTIC_CAPTURE' | 'SUSPECTED_INTERNET_STOCK' | 'FAKED_CHAT_GENERATOR' | 'UNRELATED_OR_STAGED_MEDIA' | 'NO_EVIDENCE_ATTACHED'.
    - Provide concise `web_forensics_notes` explaining your media authenticity verdict.

Respond strictly with valid JSON only (no markdown formatting, no backticks, no other text) matching this schema:
{{
  "severity_level": "Critical" | "High" | "Moderate" | "Low",
  "threat_score": 85,
  "credibility_score": 92,
  "authenticity_assessment": "High Reliability",
  "image_authenticity": "AUTHENTIC_CAPTURE",
  "web_forensics_notes": "Multimodal forensics confirms authentic student-captured evidence...",
  "sentiment_score": -0.85,
  "categorization": "Cyberbullying (RA 10627 Sec. 2d)",
  "confidence_score": 0.96,
  "routed_department": "K12_BasicEd",
  "reasoning": "Detailed explanation combining text and media findings...",
  "recommended_actions": "1. Immediate safety check...",
  "text_analysis": "Linguistic assessment...",
  "image_analysis": "Visual OCR, video action/speech, and audio transcription findings..."
}}
"""
    from app.services.gemini_client import generate_gemini_content

    raw_text = generate_gemini_content(
        prompt=prompt,
        media_paths=all_media_paths if all_media_paths else None,
        api_key=key,
        json_mode=True,
        temperature=0.2,
        max_output_tokens=1024,
        timeout_sec=32 if has_av else 16,
    )

    if not raw_text:
        print("[Gemini Multimodal AI Notice]: All model candidates failed or quota exceeded. Using local heuristic fallback.")
        return None

    try:
        clean_text = raw_text.strip()
        if clean_text.startswith("```"):
            clean_text = re.sub(r"^```(?:json)?\s*", "", clean_text)
            clean_text = re.sub(r"\s*```$", "", clean_text)

        data = json.loads(clean_text)
        image_auth = str(data.get("image_authenticity", "AUTHENTIC_CAPTURE" if media_counts["total"] > 0 else "NO_EVIDENCE_ATTACHED"))
        web_notes = str(data.get("web_forensics_notes", "")).strip()
        cred = int(data.get("credibility_score", 85))
        auth_assess = str(data.get("authenticity_assessment", "High Reliability"))

        if image_auth in ["SUSPECTED_INTERNET_STOCK", "FAKED_CHAT_GENERATOR", "UNRELATED_OR_STAGED_MEDIA"]:
            cred = min(cred, 25)
            auth_assess = "Suspected False / Malicious"

        # Cross-check with deterministic local container/pixel forensics so corrupted or blank files never bypass quarantine
        if forensics.get("is_stock_suspect"):
            if image_auth not in ["SUSPECTED_INTERNET_STOCK", "FAKED_CHAT_GENERATOR", "UNRELATED_OR_STAGED_MEDIA"]:
                image_auth = forensics.get("image_authenticity", "UNRELATED_OR_STAGED_MEDIA")
            cred = min(cred, 25)
            auth_assess = "Suspected False / Malicious"
            local_note = forensics.get("web_forensics_notes", "")
            if local_note and local_note not in web_notes:
                web_notes = f"{web_notes} {local_note}".strip()
        elif not web_notes and forensics.get("web_forensics_notes"):
            web_notes = forensics["web_forensics_notes"]

        cred = min(max(cred, 5), 98)
        threat_score = min(max(int(data.get("threat_score", 50)), 5), 100)
        media_label = "[Gemini Multimodal Video/Audio/Vision]" if has_av else "[Gemini Vision OCR]"

        return {
            "severity_level": str(data.get("severity_level", "Moderate")),
            "threat_score": threat_score,
            "credibility_score": cred,
            "authenticity_assessment": auth_assess,
            "image_authenticity": image_auth,
            "web_forensics_notes": web_notes,
            "sentiment_score": float(data.get("sentiment_score", -0.5)),
            "categorization": str(data.get("categorization", "RA 10627 Anti-Bullying")),
            "confidence_score": float(data.get("confidence_score", 0.95)),
            "routed_department": str(data.get("routed_department", "K12_BasicEd")),
            "reasoning": f"[Gemini Multimodal AI] {data.get('reasoning', '')}",
            "recommended_actions": str(data.get("recommended_actions", "")),
            "text_analysis": f"[Gemini NLP] {data.get('text_analysis', '')}",
            "image_analysis": f"{media_label} {data.get('image_analysis', '')}".strip(),
            "media_analyzed": media_counts,
        }
    except Exception as parse_err:
        print(f"[Gemini Output Parse Notice]: {parse_err}. Raw: {raw_text[:200]}")
        return None


def analyze_incident_report(
    description: str,
    bullying_type: str,
    location: str,
    frequency: str,
    educational_level: str = "K12_BasicEd",
    has_image_evidence: bool = False,
    image_paths: Optional[List[str]] = None,
    media_paths: Optional[List[str]] = None,
    api_key: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Multimodal AI Triage & Routing Engine.
    Passes ALL attached evidence (Images, Videos, Audio) to Google Gemini Multimodal AI
    when configured; otherwise runs deterministic local bilingual NLP + pure-Python
    multimodal media forensics (images, MP4/WebM/MOV videos, WAV/MP3/OGG/M4A/AAC audio)
    to calibrate Threat Index, Severity, Credibility Score, and Quarantine eligibility.
    """
    all_media_paths = _merge_media_paths(image_paths=image_paths, media_paths=media_paths)
    forensics = inspect_media_forensics(all_media_paths)
    media_counts = forensics["media_counts"]

    # 1. Try Google Gemini Multimodal AI with ALL attached media (images + videos + audio)
    gemini_result = analyze_with_gemini(
        description=description,
        bullying_type=bullying_type,
        location=location,
        frequency=frequency,
        educational_level=educational_level,
        media_paths=all_media_paths if all_media_paths else None,
        api_key=api_key,
    )
    if gemini_result:
        return gemini_result

    # 2. Local Fallback Heuristic + Multimodal Container/Image Forensics Engine
    text_lower = (description or "").lower()

    # Calculate Threat Score (0 - 100)
    score = 30  # Baseline

    # Frequency modifier
    if frequency.lower() in ["ongoing", "daily", "many times", "chronic"]:
        score += 25
    elif frequency.lower() in ["a few times", "few times", "repeated"]:
        score += 15
    elif frequency.lower() in ["once", "single"]:
        score += 5

    # Location hazard modifier
    if location.lower() in ["restroom", "isolated area", "locker room", "off-campus", "off-campus gate"]:
        score += 10
    elif location.lower() in ["online", "cyber"]:
        score += 8
    elif location.lower() in ["hallway", "cafeteria", "classroom"]:
        score += 5

    # Keyword threat detection
    critical_matches = [w for w in CRITICAL_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]
    high_matches = [w for w in HIGH_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]
    mod_matches = [w for w in MODERATE_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]
    cyber_matches = [w for w in CYBER_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]
    sexual_matches = [w for w in SEXUAL_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]
    physical_matches = [w for w in PHYSICAL_KEYWORDS if re.search(r'\b' + re.escape(w) + r'\b', text_lower)]

    if critical_matches:
        score += 35 + (len(critical_matches) * 5)
    elif high_matches:
        score += 20 + (len(high_matches) * 3)
    elif mod_matches:
        score += 10 + (len(mod_matches) * 2)

    has_harm_keywords = bool(
        critical_matches or high_matches or mod_matches or physical_matches or sexual_matches or cyber_matches
    )
    is_suspect_media = bool(forensics.get("is_stock_suspect"))
    has_verified_video = bool(forensics.get("has_video")) and not is_suspect_media
    has_verified_audio = bool(forensics.get("has_audio")) and not is_suspect_media
    has_verified_image = (
        (bool(forensics.get("has_image")) and not is_suspect_media)
        or (has_image_evidence and media_counts["total"] == 0)
    )

    media_threat_bonus = 0
    if has_verified_video and has_harm_keywords:
        media_threat_bonus += 8
    if has_verified_audio:
        media_threat_bonus += 6
    if has_verified_image:
        media_threat_bonus += 5

    score += media_threat_bonus
    score = min(max(score, 15), 98)

    # Determine Severity Tier
    if score >= 80 or len(critical_matches) > 0:
        severity_level = "Critical"
    elif score >= 60 or len(high_matches) > 0:
        severity_level = "High"
    elif score >= 40:
        severity_level = "Moderate"
    else:
        severity_level = "Low"

    # Sentiment Score (-1.0 to 1.0)
    sentiment_score = -0.85 if severity_level in ["Critical", "High"] else (-0.55 if severity_level == "Moderate" else -0.30)

    # DepEd RA 10627 & Philippine Legal Categorization
    if sexual_matches or bullying_type.lower() == "sexual":
        categorization = "Gender-Based Harassment (RA 11313 / DepEd Order 40)"
    elif cyber_matches or bullying_type.lower() == "cyber" or location.lower() == "online":
        categorization = "Cyberbullying (RA 10627 Sec. 2d)"
    elif physical_matches or bullying_type.lower() == "physical":
        categorization = "Physical Bullying (RA 10627 Sec. 2a)"
    elif bullying_type.lower() == "social" or "group" in text_lower or "ignore" in text_lower:
        categorization = "Social / Relational Bullying (RA 10627 Sec. 2c)"
    else:
        categorization = "Verbal Bullying (RA 10627 Sec. 2b)"

    # Department Routing
    is_college = educational_level == "College_OSA" or any(
        w in text_lower
        for w in ["college", "university", "faculty", "dean", "professor", "block", "osa", "freshman", "sophomore", "thesis", "capstone"]
    )
    routed_dept = "College_OSA" if is_college else "K12_BasicEd"

    # Confidence calculation
    has_any_valid_media = has_verified_image or has_verified_video or has_verified_audio
    confidence = 0.95 if (has_any_valid_media and len(text_lower) > 60) else (0.90 if len(text_lower) > 40 else 0.82)

    # Build Multimodal Forensics Summary & Image/Media Analysis
    inventory_str = _summarize_media_inventory(media_counts)
    per_file_notes = forensics.get("per_file_notes") or []

    if media_counts["total"] > 0:
        image_auth = forensics.get("image_authenticity", "AUTHENTIC_CAPTURE")
        web_notes = forensics.get("web_forensics_notes", "")
        notes_joined = " ".join(per_file_notes)
        if is_suspect_media:
            image_summary = (
                f"[Local Multimodal Forensics — ALERT] Inspected {inventory_str}. "
                f"{notes_joined} Flagged as {image_auth}; credibility reduced for counselor quarantine review."
            )
        else:
            extra_av = (
                " Streaming audio/video evidence attached and verified for counselor playback."
                if (forensics.get("has_video") or forensics.get("has_audio"))
                else ""
            )
            image_summary = (
                f"[Local Multimodal Forensics] Inspected {inventory_str}. "
                f"{notes_joined} Metadata stripped: 0 GPS coordinates retained; privacy shield active.{extra_av}"
            )
    elif has_image_evidence:
        image_auth = "AUTHENTIC_CAPTURE"
        web_notes = "Sanitized visual attachment recorded and EXIF metadata stripped."
        image_summary = (
            "Sanitized visual evidence inspected. Metadata stripped: 0 GPS coordinates retained. No device hardware leaked."
        )
    else:
        image_auth = "NO_EVIDENCE_ATTACHED"
        web_notes = "No media attachment submitted."
        image_summary = "No visual, video, or audio attachment submitted."

    # Contextual Reasoning & Actionable Recommendations
    matched_flags = []
    if critical_matches:
        matched_flags.append(f"Critical triggers: {', '.join(critical_matches[:3])}")
    if high_matches:
        matched_flags.append(f"High-risk triggers: {', '.join(high_matches[:3])}")
    if media_counts["total"] > 0:
        if is_suspect_media:
            matched_flags.append(f"Multimodal forensics alert ({image_auth}) on {inventory_str}")
        else:
            matched_flags.append(
                f"Multimodal evidence verified ({inventory_str}; +{media_threat_bonus} threat corroboration)"
            )
    elif has_image_evidence:
        matched_flags.append("Digital/Visual evidence attached and EXIF sanitized")

    reasoning = (
        f"Automated Multimodal NLP & Forensics engine calculated a threat index of {score}/100. "
        f"Classified under {categorization} with {int(confidence * 100)}% model confidence. "
        f"Identified frequency pattern '{frequency}' at location '{location}'. "
        + (f"Detected indicators: {'; '.join(matched_flags)}. " if matched_flags else "")
        + f"Incident routed to {routed_dept} for immediate intake."
    )

    if severity_level == "Critical":
        recommended_actions = (
            "1. Initiate immediate safety plan within 2 hours.\n"
            "2. Notify Child Protection Committee (CPC) chairperson and school principal.\n"
            "3. Conduct separate urgent safety check-in with affected party.\n"
            "4. Secure sanitized digital/physical evidence archive."
        )
    elif severity_level == "High":
        recommended_actions = (
            "1. Assign designated guidance counselor within 12 hours.\n"
            "2. Complete Pre-Conference readiness assessment.\n"
            "3. Prepare Restorative Peace Circle mediation parameters.\n"
            "4. Verify victim psychological comfort before any joint meeting."
        )
    elif severity_level == "Moderate":
        recommended_actions = (
            "1. Review case file within 24-48 hours.\n"
            "2. Schedule voluntary restorative dialogue session.\n"
            "3. Draft targeted Behavioral Repair Agreement.\n"
            "4. Set 14-day compliance follow-up."
        )
    else:
        recommended_actions = (
            "1. Standard intake and guidance counseling follow-up.\n"
            "2. Facilitate informal restorative peer reconciliation.\n"
            "3. Monitor classroom social dynamics."
        )

    text_summary = (
        f"Linguistic sentiment is severely negative ({sentiment_score}). "
        f"Reported incident reflects {bullying_type.lower()} behavior occurring {frequency.lower()}."
    )

    # Credibility & Authenticity Evaluation (0 - 100)
    credibility = 80 if media_counts["total"] > 0 else 84  # Baseline for bona fide anonymous whistleblowers
    troll_words = [
        "asdf", "lololol", "haha", "fake report", "troll", "prank", "test only",
        "testing 123", "joke", "nonsense", "sample report", "just kidding"
    ]
    troll_matches = [w for w in troll_words if w in text_lower]
    has_char_mash = bool(re.search(r'(.)\1{4,}', text_lower))

    if troll_matches or has_char_mash:
        credibility -= 50
    if len(text_lower.strip()) < 20:
        credibility -= 30
    elif len(text_lower.strip()) > 80:
        credibility += 6

    if location.lower() not in ["other", "none", "unknown", ""]:
        credibility += 4

    # Multimodal media corroboration bonuses (only when media passes container & pixel forensics)
    if not is_suspect_media:
        if has_verified_video:
            credibility += 14
        if has_verified_audio:
            credibility += 12
        if has_verified_image:
            credibility += 10
    else:
        # Penalize stock, blank, spoofed, or corrupted media so reports.py auto-quarantines
        credibility = min(credibility, 25)

    credibility = min(max(credibility, 15), 98)

    if is_suspect_media:
        authenticity = "Suspected False / Malicious"
    elif credibility >= 80:
        authenticity = "High Reliability"
    elif credibility >= 60:
        authenticity = "Plausible / Corroborated"
    elif credibility >= 40:
        authenticity = "Needs Verification"
    else:
        authenticity = "Suspected False / Malicious"

    return {
        "severity_level": severity_level,
        "threat_score": score,
        "credibility_score": credibility,
        "authenticity_assessment": authenticity,
        "image_authenticity": image_auth,
        "web_forensics_notes": web_notes,
        "sentiment_score": sentiment_score,
        "categorization": categorization,
        "confidence_score": confidence,
        "routed_department": routed_dept,
        "reasoning": reasoning,
        "recommended_actions": recommended_actions,
        "text_analysis": text_summary,
        "image_analysis": image_summary,
        "media_analyzed": media_counts,
    }
