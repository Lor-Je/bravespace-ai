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
    "sumbag", "gisumbag", "sinumbag", "gikulata", "gisipa", "gitukmod", "gisagpa", "patid",
    "hulga", "gidaogdaog", "hadlok", "threaten", "threatened", "threatening", "threat"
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
    "suntok", "sampal", "tadyak", "tulak", "pasa", "nasaktan", "locker", "hallway", "cornered",
    "sumbag", "gisumbag", "sinumbag", "kulata", "gikulata", "sipa", "gisipa",
    "tukmod", "gitukmod", "sagpa", "gisagpa", "bun-og", "likod", "patid"
]

VALID_EVIDENCE_ALIGNMENTS = {
    "ALIGNED_CORROBORATED",
    "PARTIALLY_ALIGNED",
    "MISMATCH_CONTRADICTS",
    "MEME_OR_TROLL_MEDIA",
    "NO_EVIDENCE",
}

FLAGGED_MEDIA_AUTH_VALUES = {
    "SUSPECTED_INTERNET_STOCK",
    "FAKED_CHAT_GENERATOR",
    "UNRELATED_OR_STAGED_MEDIA",
}


def _resolve_routed_department(educational_level: str, text_lower: str, suggested: Optional[str] = None) -> str:
    """Strictly respects explicit K12_BasicEd vs College_OSA educational_level."""
    if educational_level == "College_OSA":
        return "College_OSA"
    if educational_level == "K12_BasicEd":
        return "K12_BasicEd"
    if suggested in ("College_OSA", "K12_BasicEd"):
        return suggested
    is_college = any(
        w in text_lower
        for w in ["college", "university", "faculty", "dean", "professor", "osa", "freshman", "sophomore", "thesis", "capstone"]
    )
    return "College_OSA" if is_college else "K12_BasicEd"


def _strip_alignment_prefix(notes: str) -> str:
    return re.sub(r"^\s*Alignment:\s*[A-Z_]+\s*\|\s*", "", (notes or "").strip(), flags=re.IGNORECASE).strip()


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

Carefully analyze this anonymous student bullying report together with ALL attached multimodal evidence (Images, Videos, and/or Audio). Understand English, Tagalog/Filipino, and Cebuano/Bisaya (for example, "Gi sumbag akong likod" means "My back was punched" -> Physical Bullying RA 10627 Sec. 2a):
- Incident Description: {description}
- Stated Bullying Type: {bullying_type}
- Campus Location: {location}
- Incident Frequency: {frequency}
- Educational Level: {educational_level}
- Attached Media Evidence: {media_inventory}

Your tasks:
1. TRUE VISUAL, VIDEO & AUDIO INSPECTION + EVIDENCE-TO-REPORT ALIGNMENT:
   - ACTUALLY LOOK at every attached image, WATCH every attached video frame-by-frame, and LISTEN to every attached audio/video soundtrack.
   - Describe in plain, conversational English literally what you SEE and HEAR — start `media_observation` with phrases like "Based on the attached video, the footage shows...", "Based on the attached video, it appears to be...", "According to the attached image, I can see...", or "In the attached audio clip, I can hear...".
   - EXPLICITLY DETECT AND CALL OUT BY NAME/DESCRIPTION any internet memes, viral brainrot videos (such as "Tung Tung Sahur", Skibidi Toilet, Italian brainrot / AI-generated surreal wooden or cartoon characters, TikTok edits, gaming clips, anime/cartoon clips, reaction memes), stock photos (Shutterstock, Getty, Pinterest, Reddit), fake chat generators (mismatched fonts, spoofed status bar), blank screens, or random unrelated footage!
   - Compare what you literally see and hear directly against the student's written claim (`Incident Description`) and classify `evidence_alignment` strictly as ONE of:
     * "ALIGNED_CORROBORATED": The image, video, or audio genuinely depicts and supports the reported bullying incident (e.g., actual chat threat OCR, real injury/bruise, real hallway confrontation, real spoken threat).
     * "PARTIALLY_ALIGNED": The media shows plausible campus/chat context related to the claim, but key details cannot be fully confirmed and need counselor verification.
     * "MISMATCH_CONTRADICTS": The media is unrelated to or directly contradicts the written claim (random footage, unrelated photo, staged/blank/corrupted clip).
     * "MEME_OR_TROLL_MEDIA": The media is an internet meme, brainrot video (e.g., "Tung Tung Sahur"), cartoon/anime/gaming clip, TikTok edit, prank media, or obvious troll upload with nothing to do with a real bullying incident.
     * "NO_EVIDENCE": No image, video, or audio file was attached.
2. THREAT INDEX (0-100) & SEVERITY CALIBRATION:
   - Calibrate `threat_score` (0-100) directly from combined Text + Image + Video + Audio evidence.
   - Corroborated physical violence, weapons, self-harm, or explicit spoken/written threats in genuine image, video, or audio MUST raise `threat_score` & `severity_level` AND boost `credibility_score` (85-98, 'High Reliability').
   - If `evidence_alignment` is 'MEME_OR_TROLL_MEDIA' or 'MISMATCH_CONTRADICTS', this is likely a fake/prank submission: you MUST drop `credibility_score` to <= 18 ('Suspected False / Malicious'), set `image_authenticity` to 'UNRELATED_OR_STAGED_MEDIA' (or 'SUSPECTED_INTERNET_STOCK' / 'FAKED_CHAT_GENERATOR'), and keep `threat_score` <= 22 with `severity_level` = 'Low'.
   - Output `severity_level`: 'Critical' (80-100 or immediate corroborated life threats/weapons/suicide/extortion), 'High' (60-79), 'Moderate' (40-59), or 'Low' (0-39).
3. SENTIMENT SCORE: Output a float from -1.0 (severe emotional distress/trauma) to +1.0 (neutral).
4. LEGAL CATEGORIZATION: Map precisely to one of:
   - 'Physical Bullying (RA 10627 Sec. 2a)'
   - 'Verbal Bullying (RA 10627 Sec. 2b)'
   - 'Social / Relational Bullying (RA 10627 Sec. 2c)'
   - 'Cyberbullying (RA 10627 Sec. 2d)'
   - 'Gender-Based Harassment (RA 11313 / DepEd Order 40)'
5. ROUTED DEPARTMENT: Output strictly '{educational_level}' ('K12_BasicEd' for Child Protection Committee or 'College_OSA' for Office of Student Affairs).
6. CONTEXTUAL REASONING (`reasoning`): MUST open with or prominently include your plain-English visual/video/audio observation and evidence alignment verdict (so counselors immediately see what you saw/heard on the Overview tab), followed by your combined triage assessment.
7. RECOMMENDED ACTIONS: Numbered actionable steps for guidance counselors under DepEd Order No. 40 (or quarantine/verification steps if prank/meme media was detected).
8. TEXT ANALYSIS (`text_analysis`): Linguistic evaluation of English/Tagalog/Cebuano words used, threats, and emotional tone.
9. PLAIN-ENGLISH MEDIA OBSERVATION (`media_observation`) & MULTIMODAL ANALYSIS (`image_analysis`):
   - `media_observation`: 1-3 plain-English sentences describing literally what you saw/heard in the image/video/audio and whether it aligns with or contradicts the written report (example for a meme prank: "Based on the attached video, it appears to be the popular 'Tung Tung Sahur' internet brainrot meme rather than any real physical assault or bullying incident. Because the video has nothing to do with the claim 'Gi sumbag akong likod', the report is likely false or a prank."). If no media was attached, state "No visual, video, or audio media was attached to this report."
   - `image_analysis`: Detailed OCR, visual scene, video action/speech, and audio transcription findings supporting `media_observation`.
10. CREDIBILITY SCORE (0-100) & AUTHENTICITY VERDICT:
    - Corroborated narratives with genuine image/video/audio evidence (`ALIGNED_CORROBORATED`) score 85-98 ('High Reliability').
    - Partially aligned evidence (`PARTIALLY_ALIGNED`) caps at <= 72 ('Needs Verification' or 'Plausible / Corroborated').
    - Unrelated memes, brainrot videos, stock photos, fake chat generators, blank/corrupted clips, or media contradicting the claim MUST classify `image_authenticity` as 'UNRELATED_OR_STAGED_MEDIA', 'SUSPECTED_INTERNET_STOCK', or 'FAKED_CHAT_GENERATOR' and drop `credibility_score` to <= 18 ('Suspected False / Malicious').
    - Output `authenticity_assessment`: 'High Reliability' | 'Plausible / Corroborated' | 'Needs Verification' | 'Suspected False / Malicious'.
    - Output `image_authenticity`: 'AUTHENTIC_CAPTURE' | 'SUSPECTED_INTERNET_STOCK' | 'FAKED_CHAT_GENERATOR' | 'UNRELATED_OR_STAGED_MEDIA' | 'NO_EVIDENCE_ATTACHED'.
    - Provide concise `web_forensics_notes` explaining your visual/media authenticity & alignment verdict.

Respond strictly with valid JSON only (no markdown formatting, no backticks, no other text) matching this schema:
{{
  "severity_level": "Critical" | "High" | "Moderate" | "Low",
  "threat_score": 85,
  "credibility_score": 92,
  "authenticity_assessment": "High Reliability",
  "image_authenticity": "AUTHENTIC_CAPTURE",
  "evidence_alignment": "ALIGNED_CORROBORATED" | "PARTIALLY_ALIGNED" | "MISMATCH_CONTRADICTS" | "MEME_OR_TROLL_MEDIA" | "NO_EVIDENCE",
  "media_observation": "Based on the attached video, the footage clearly shows...",
  "web_forensics_notes": "Multimodal inspection confirms...",
  "sentiment_score": -0.85,
  "categorization": "Cyberbullying (RA 10627 Sec. 2d)",
  "confidence_score": 0.96,
  "routed_department": "{educational_level}",
  "reasoning": "Based on the attached video, the footage clearly shows... Combined with the written report...",
  "recommended_actions": "1. Immediate safety check...",
  "text_analysis": "Linguistic assessment...",
  "image_analysis": "Detailed visual OCR, video action/speech, and audio transcription findings..."
}}
"""
    from app.services.gemini_client import generate_gemini_content

    raw_text = generate_gemini_content(
        prompt=prompt,
        media_paths=all_media_paths if all_media_paths else None,
        api_key=key,
        json_mode=True,
        temperature=0.2,
        max_output_tokens=1400,
        timeout_sec=40 if has_av else 18,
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
        has_attached_media = media_counts["total"] > 0
        image_auth = str(
            data.get("image_authenticity", "AUTHENTIC_CAPTURE" if has_attached_media else "NO_EVIDENCE_ATTACHED")
        ).upper().strip()
        evidence_alignment = str(data.get("evidence_alignment", "")).upper().strip()
        media_observation = str(data.get("media_observation", "")).strip()
        web_notes_body = _strip_alignment_prefix(str(data.get("web_forensics_notes", "")))
        cred = int(data.get("credibility_score", 85))
        threat_score = int(data.get("threat_score", 50))
        severity_level = str(data.get("severity_level", "Moderate")).strip() or "Moderate"
        auth_assess = str(data.get("authenticity_assessment", "High Reliability")).strip() or "High Reliability"

        # Normalize evidence_alignment
        if not has_attached_media:
            evidence_alignment = "NO_EVIDENCE"
            image_auth = "NO_EVIDENCE_ATTACHED"
        elif evidence_alignment not in VALID_EVIDENCE_ALIGNMENTS:
            if image_auth in FLAGGED_MEDIA_AUTH_VALUES:
                evidence_alignment = "MISMATCH_CONTRADICTS"
            elif image_auth == "AUTHENTIC_CAPTURE":
                evidence_alignment = "ALIGNED_CORROBORATED"
            else:
                evidence_alignment = "PARTIALLY_ALIGNED"

        # Cross-check with deterministic local container/pixel forensics so corrupted or blank files never bypass quarantine
        if forensics.get("is_stock_suspect"):
            if evidence_alignment not in ("MISMATCH_CONTRADICTS", "MEME_OR_TROLL_MEDIA"):
                evidence_alignment = "MISMATCH_CONTRADICTS"
            if image_auth not in FLAGGED_MEDIA_AUTH_VALUES:
                image_auth = forensics.get("image_authenticity", "UNRELATED_OR_STAGED_MEDIA")
            local_note = forensics.get("web_forensics_notes", "")
            if local_note and local_note not in web_notes_body:
                web_notes_body = f"{web_notes_body} {local_note}".strip()
        elif not web_notes_body and forensics.get("web_forensics_notes"):
            web_notes_body = forensics["web_forensics_notes"]

        # CRITICAL HARD CALIBRATION based on evidence alignment & authenticity
        if evidence_alignment in ("MISMATCH_CONTRADICTS", "MEME_OR_TROLL_MEDIA") or image_auth in FLAGGED_MEDIA_AUTH_VALUES:
            if image_auth not in FLAGGED_MEDIA_AUTH_VALUES:
                image_auth = "UNRELATED_OR_STAGED_MEDIA"
            cred = min(cred, 18)
            auth_assess = "Suspected False / Malicious"
            threat_score = min(threat_score, 22)
            severity_level = "Low"
        elif evidence_alignment == "PARTIALLY_ALIGNED":
            cred = min(cred, 72)
            if auth_assess == "High Reliability":
                auth_assess = "Needs Verification"
        elif (
            evidence_alignment == "ALIGNED_CORROBORATED"
            and image_auth == "AUTHENTIC_CAPTURE"
            and not forensics.get("is_stock_suspect")
        ):
            cred = min(max(cred, 85), 98)
            auth_assess = "High Reliability"

        cred = min(max(cred, 5), 98)
        threat_score = min(max(threat_score, 5), 100)

        alignment_tag = evidence_alignment if evidence_alignment in VALID_EVIDENCE_ALIGNMENTS else "NO_EVIDENCE"
        if not web_notes_body:
            web_notes_body = "Multimodal visual and report alignment review completed."
        web_notes = f"Alignment: {alignment_tag} | {web_notes_body}"

        media_label = "[Gemini Video/Audio/Vision Verdict]" if has_av else "[Gemini Vision Verdict]"
        raw_image_analysis = str(data.get("image_analysis", "")).strip()
        if media_observation:
            if not raw_image_analysis:
                combined_image_analysis = media_observation
            elif media_observation.lower() in raw_image_analysis.lower():
                combined_image_analysis = raw_image_analysis
            else:
                combined_image_analysis = f"{media_observation} {raw_image_analysis}".strip()
        else:
            combined_image_analysis = raw_image_analysis

        raw_reasoning = str(data.get("reasoning", "")).strip()
        if media_observation and media_observation.lower() not in raw_reasoning.lower():
            combined_reasoning = f"{media_observation} {raw_reasoning}".strip()
        else:
            combined_reasoning = raw_reasoning

        routed_dept = _resolve_routed_department(
            educational_level=educational_level,
            text_lower=(description or "").lower(),
            suggested=str(data.get("routed_department", "")).strip(),
        )

        return {
            "severity_level": severity_level,
            "threat_score": threat_score,
            "credibility_score": cred,
            "authenticity_assessment": auth_assess,
            "image_authenticity": image_auth,
            "evidence_alignment": alignment_tag,
            "media_observation": media_observation,
            "web_forensics_notes": web_notes,
            "sentiment_score": float(data.get("sentiment_score", -0.5)),
            "categorization": str(data.get("categorization", "RA 10627 Anti-Bullying")),
            "confidence_score": float(data.get("confidence_score", 0.95)),
            "routed_department": routed_dept,
            "reasoning": f"[Gemini Multimodal AI] {combined_reasoning}".strip(),
            "recommended_actions": str(data.get("recommended_actions", "")),
            "text_analysis": f"[Gemini NLP] {data.get('text_analysis', '')}".strip(),
            "image_analysis": f"{media_label} {combined_image_analysis}".strip(),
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

    is_suspect_media = bool(forensics.get("is_stock_suspect"))
    has_uninspected_media = (media_counts["total"] > 0 and not is_suspect_media) or (
        has_image_evidence and media_counts["total"] == 0
    )

    # Honest Offline Fallback: NEVER award threat bonuses for uninspected visual/video/audio media.
    # If container/pixel forensics flagged stock/blank/corrupted media, suppress alarm to Low.
    score = min(max(score, 15), 98)
    if is_suspect_media:
        score = min(score, 25)
        severity_level = "Low"
    elif score >= 80 or len(critical_matches) > 0:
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

    # Department Routing (strictly respects educational_level)
    routed_dept = _resolve_routed_department(educational_level=educational_level, text_lower=text_lower)

    # Confidence calculation (never inflate confidence for uninspected offline media)
    if has_uninspected_media:
        confidence = 0.82 if len(text_lower) > 60 else (0.78 if len(text_lower) > 40 else 0.72)
    else:
        confidence = 0.90 if len(text_lower) > 40 else 0.82

    # Build Honest Offline Container Forensics Summary & Image/Media Analysis
    inventory_str = _summarize_media_inventory(media_counts)
    per_file_notes = forensics.get("per_file_notes") or []
    notes_joined = " ".join(per_file_notes).strip()
    has_configured_key = bool((api_key or settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")).strip())
    offline_reason = (
        "Cloud Vision/Video AI request timed out or temporarily unavailable"
        if has_configured_key
        else "no GEMINI_API_KEY configured"
    )

    if media_counts["total"] > 0:
        if is_suspect_media:
            image_auth = forensics.get("image_authenticity", "UNRELATED_OR_STAGED_MEDIA")
            web_notes = f"Alignment: MISMATCH_CONTRADICTS | {notes_joined}".strip()
            image_summary = (
                f"[Offline Container Check — ALERT] Inspected {inventory_str}. "
                f"{notes_joined} Flagged as {image_auth}; credibility reduced for counselor quarantine review."
            )
        else:
            image_auth = "UNVERIFIED_OFFLINE"
            container_detail = f" ({notes_joined})" if notes_joined else ""
            web_notes = (
                f"Alignment: UNVERIFIED_OFFLINE | Valid container detected{container_detail}, "
                f"but Google Gemini Vision/Video AI is offline ({offline_reason}). "
                "Actual visual/video content could not be inspected automatically — manual counselor playback is required."
            )
            image_summary = (
                f"[Offline Container Check Only — Cloud Vision AI Offline] Inspected {inventory_str}. "
                f"{notes_joined} Because Google Gemini Multimodal AI is currently offline ({offline_reason}), "
                "the system could NOT watch the video or inspect visual content to verify whether it matches the written report. "
                "Manual counselor playback is required before relying on credibility."
            )
    elif has_image_evidence:
        image_auth = "UNVERIFIED_OFFLINE"
        web_notes = (
            f"Alignment: UNVERIFIED_OFFLINE | Valid container detected, but Google Gemini Vision/Video AI is offline "
            f"({offline_reason}). Actual visual/video content could not be inspected automatically — "
            "manual counselor playback is required."
        )
        image_summary = (
            "[Offline Container Check Only — Cloud Vision AI Offline] Attached media recorded with EXIF stripped. "
            f"Because Google Gemini Multimodal AI is currently offline ({offline_reason}), the system could NOT "
            "watch the video or inspect visual content to verify whether it matches the written report. "
            "Manual counselor playback is required before relying on credibility."
        )
    else:
        image_auth = "NO_EVIDENCE_ATTACHED"
        web_notes = "Alignment: NO_EVIDENCE | No media attachment submitted."
        image_summary = "No visual, video, or audio attachment submitted."

    # Contextual Reasoning & Actionable Recommendations
    matched_flags = []
    if critical_matches:
        matched_flags.append(f"Critical triggers: {', '.join(critical_matches[:3])}")
    if high_matches:
        matched_flags.append(f"High-risk triggers: {', '.join(high_matches[:3])}")
    if media_counts["total"] > 0:
        if is_suspect_media:
            matched_flags.append(f"Offline container forensics alert ({image_auth}) on {inventory_str}")
        else:
            matched_flags.append(
                f"Attached media ({inventory_str}) passed container checks only — Cloud Vision/Video AI is offline, "
                "so visual/audio content alignment with the report requires manual counselor review"
            )
    elif has_image_evidence:
        matched_flags.append(
            "Attached media passed container checks only — Cloud Vision/Video AI is offline, "
            "so visual/audio content alignment with the report requires manual counselor review"
        )

    reasoning = (
        f"Automated NLP & Offline Container Check engine calculated a threat index of {score}/100. "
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
    credibility = 80 if (media_counts["total"] > 0 or has_image_evidence) else 84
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

    # Honest Offline Fallback Calibration:
    # - Suspect/corrupted/blank/stock media -> cap credibility <= 20 & quarantine
    # - Valid container with Cloud Vision AI offline -> NO +14/+12/+10 bonuses; cap <= 62 & Needs Verification
    if is_suspect_media:
        credibility = min(credibility, 20)
    elif has_uninspected_media:
        credibility = min(credibility, 62)

    credibility = min(max(credibility, 15), 98)

    if is_suspect_media:
        authenticity = "Suspected False / Malicious"
    elif has_uninspected_media:
        authenticity = "Suspected False / Malicious" if credibility < 40 else "Needs Verification"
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
