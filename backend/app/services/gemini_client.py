"""
Lightweight, Render-512MB-safe Google Gemini Multimodal REST Client.
Uses direct HTTPS calls to Google's Generative Language API with strict per-model
timeouts, automatic skipping of retired models, clean cascade fallback across
verified live Flash-Lite / Flash models, and full multimodal encoding for
Images, Videos, and Audio (inlineData <= 10 MB + Gemini Files API 10–25 MB with
guaranteed cleanup in finally).
"""
import base64
import io
import os
import re
import time
from typing import Any, Dict, List, Optional, Tuple
import requests
from PIL import Image
from app.core.config import settings


def _sanitize_error_text(err: Any, api_key: Optional[str] = None) -> str:
    """Redacts any API key tokens before writing diagnostic notices to logs."""
    text = str(err or "")
    if api_key:
        text = text.replace(api_key, "[REDACTED]")
    text = re.sub(r"([?&]key=)[^&\s'\"]+", r"\1[REDACTED]", text)
    return text

RETIRED_MODELS = {
    "gemini-1.5-flash",
    "gemini-1.5-flash-latest",
    "gemini-1.5-pro",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
}

DEFAULT_LIVE_MODELS = [
    "gemini-3.8-flash",
    "gemini-3.7-flash",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-flash-latest",
    "gemini-flash-lite-latest",
]

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov", ".m4v"}
AUDIO_EXTENSIONS = {".wav", ".mp3", ".ogg", ".m4a", ".aac"}
ALL_MEDIA_EXTENSIONS = IMAGE_EXTENSIONS | VIDEO_EXTENSIONS | AUDIO_EXTENSIONS

VIDEO_MIME_BY_EXT = {
    ".mp4": "video/mp4",
    ".m4v": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
}

AUDIO_MIME_BY_EXT = {
    ".wav": "audio/wav",
    ".mp3": "audio/mpeg",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
    ".aac": "audio/aac",
}

INLINE_MEDIA_MAX_BYTES = 10 * 1024 * 1024  # 10 MB inlineData threshold
FILES_API_MAX_BYTES = 25 * 1024 * 1024     # 25 MB Files API cap
MAX_MEDIA_PARTS = 5


def get_candidate_models(preferred: Optional[str] = None) -> List[str]:
    configured = (preferred or settings.GEMINI_MODEL or "").strip()
    ordered: List[str] = []
    if configured and configured not in RETIRED_MODELS:
        ordered.append(configured)
    ordered.extend(DEFAULT_LIVE_MODELS)
    seen = set()
    return [m for m in ordered if not (m in seen or seen.add(m))]


def get_media_kind_and_mime(path: str) -> Tuple[Optional[str], Optional[str]]:
    """Classifies a local media file path into (media_kind, mime_type)."""
    if not path:
        return None, None
    p_str = str(path)
    ext = os.path.splitext(p_str.lower())[1]
    base = os.path.basename(p_str.lower())

    if ext in IMAGE_EXTENSIONS:
        return "image", "image/jpeg"
    if ext == ".webm" and base.startswith("sanitized_audio_"):
        return "audio", "audio/webm"
    if ext in VIDEO_EXTENSIONS:
        return "video", VIDEO_MIME_BY_EXT.get(ext, "video/mp4")
    if ext in AUDIO_EXTENSIONS:
        return "audio", AUDIO_MIME_BY_EXT.get(ext, "audio/mpeg")
    return None, None


def _encode_image_part(image_path: str) -> Optional[Dict[str, Any]]:
    if not image_path or not os.path.exists(image_path):
        return None
    if os.path.splitext(str(image_path).lower())[1] not in IMAGE_EXTENSIONS:
        return None
    try:
        with Image.open(image_path) as img:
            rgb = img.convert("RGB")
            rgb.thumbnail((1024, 1024))
            buf = io.BytesIO()
            rgb.save(buf, format="JPEG", quality=82, optimize=True)
            rgb.close()
            raw = buf.getvalue()
            buf.close()
        return {
            "inlineData": {
                "mimeType": "image/jpeg",
                "data": base64.b64encode(raw).decode("ascii"),
            }
        }
    except Exception as err:
        print(f"[Gemini Image Encode Warning]: {err}")
        return None


def _encode_media_part(path: str) -> Optional[Dict[str, Any]]:
    """
    Encodes a local image, video, or audio file into a Gemini REST `inlineData` part.
    - Images (.jpg/.jpeg/.png/.webp/.gif): Pillow thumbnail <= 1024px JPEG `image/jpeg`.
    - Video/Audio <= 10 MB: base64 `inlineData` with exact video/* or audio/* MIME type.
    Returns None for unsupported extensions, missing/empty files, or AV files > 10 MB.
    """
    if not path or not os.path.exists(path) or not os.path.isfile(path):
        return None

    kind, mime = get_media_kind_and_mime(path)
    if not kind or not mime:
        return None

    if kind == "image":
        return _encode_image_part(path)

    try:
        file_size = os.path.getsize(path)
        if file_size <= 0 or file_size > INLINE_MEDIA_MAX_BYTES:
            return None
        with open(path, "rb") as f:
            raw = f.read()
        encoded = base64.b64encode(raw).decode("ascii")
        del raw
        return {
            "inlineData": {
                "mimeType": mime,
                "data": encoded,
            }
        }
    except Exception as err:
        print(f"[Gemini Media Encode Warning]: {err}")
        return None


def _delete_gemini_file(file_name: str, api_key: str) -> None:
    """Deletes a temporary uploaded media file from Google's Files API."""
    if not file_name or not api_key:
        return
    clean_name = file_name.lstrip("/")
    url = f"https://generativelanguage.googleapis.com/v1beta/{clean_name}?key={api_key}"
    try:
        requests.delete(url, timeout=10)
    except Exception as err:
        print(f"[Gemini Files API Cleanup Notice]: {_sanitize_error_text(err, api_key)}")


def _upload_gemini_file(
    path: str,
    mime: str,
    api_key: str,
    poll_timeout_sec: float = 15.0,
) -> Optional[Tuple[Dict[str, Any], str]]:
    """
    Streams a large audio/video file (10–25 MB) to Google Gemini Files API using
    raw upload protocol, polls until state == ACTIVE (up to 15s), and returns
    (fileData part, file_name) for guaranteed deletion after inference.
    """
    upload_url = f"https://generativelanguage.googleapis.com/upload/v1beta/files?key={api_key}"
    headers = {
        "X-Goog-Upload-Protocol": "raw",
        "X-Goog-Upload-Header-Content-Type": mime,
        "Content-Type": mime,
    }
    file_name: Optional[str] = None
    try:
        with open(path, "rb") as fh:
            resp = requests.post(upload_url, headers=headers, data=fh, timeout=30)
        if resp.status_code not in (200, 201):
            print(f"[Gemini Files API Upload HTTP {resp.status_code}]: {resp.text[:160]}")
            return None

        payload = resp.json()
        file_obj = payload.get("file") if isinstance(payload.get("file"), dict) else payload
        file_name = file_obj.get("name")
        file_uri = file_obj.get("uri")
        state = str(file_obj.get("state") or "ACTIVE").upper()

        if not file_name or not file_uri:
            return None

        deadline = time.monotonic() + poll_timeout_sec
        clean_name = file_name.lstrip("/")
        while state != "ACTIVE" and time.monotonic() < deadline:
            if state == "FAILED":
                _delete_gemini_file(file_name, api_key)
                return None
            time.sleep(1.5)
            poll_url = f"https://generativelanguage.googleapis.com/v1beta/{clean_name}?key={api_key}"
            poll_resp = requests.get(poll_url, timeout=10)
            if poll_resp.status_code == 200:
                poll_data = poll_resp.json()
                poll_obj = poll_data.get("file") if isinstance(poll_data.get("file"), dict) else poll_data
                state = str(poll_obj.get("state") or state).upper()
                file_uri = poll_obj.get("uri") or file_uri
            else:
                break

        if state != "ACTIVE":
            _delete_gemini_file(file_name, api_key)
            return None

        return (
            {
                "fileData": {
                    "mimeType": mime,
                    "fileUri": file_uri,
                }
            },
            file_name,
        )
    except Exception as err:
        print(f"[Gemini Files API Error]: {_sanitize_error_text(err, api_key)}")
        if file_name:
            _delete_gemini_file(file_name, api_key)
        return None


def build_media_parts(
    media_paths: Optional[List[str]],
    api_key: Optional[str] = None,
) -> Tuple[List[Dict[str, Any]], List[str]]:
    """
    Converts a list of local media paths (images, videos, audio) into Gemini REST
    content parts. Uses inlineData for images and <= 10 MB audio/video, and the
    Google Gemini Files API for 10–25 MB audio/video clips.
    Returns (parts, uploaded_file_names) so callers can DELETE uploaded files in finally.
    """
    parts: List[Dict[str, Any]] = []
    uploaded_file_names: List[str] = []
    if not media_paths:
        return parts, uploaded_file_names

    seen = set()
    unique_paths: List[str] = []
    for raw_p in media_paths:
        if not raw_p:
            continue
        p_str = str(raw_p)
        if p_str not in seen:
            seen.add(p_str)
            unique_paths.append(p_str)

    for p in unique_paths[:MAX_MEDIA_PARTS]:
        if not os.path.exists(p) or not os.path.isfile(p):
            continue
        kind, mime = get_media_kind_and_mime(p)
        if not kind or not mime:
            continue

        if kind == "image":
            part = _encode_image_part(p)
            if part:
                parts.append(part)
            continue

        try:
            file_size = os.path.getsize(p)
        except OSError:
            continue

        if file_size <= 0 or file_size > FILES_API_MAX_BYTES:
            print(f"[Gemini Media Skip]: File size {file_size} bytes outside 1B–25MB window ({p})")
            continue

        if file_size <= INLINE_MEDIA_MAX_BYTES:
            part = _encode_media_part(p)
            if part:
                parts.append(part)
        elif api_key:
            uploaded = _upload_gemini_file(p, mime, api_key=api_key)
            if uploaded:
                part, fname = uploaded
                parts.append(part)
                uploaded_file_names.append(fname)

    return parts, uploaded_file_names


def _parts_contain_av(parts: List[Dict[str, Any]]) -> bool:
    for part in parts:
        inline = part.get("inlineData") or {}
        fdata = part.get("fileData") or {}
        mime = str(inline.get("mimeType") or fdata.get("mimeType") or "").lower()
        if mime.startswith("video/") or mime.startswith("audio/"):
            return True
    return False


def generate_gemini_content(
    prompt: str,
    image_paths: Optional[List[str]] = None,
    media_paths: Optional[List[str]] = None,
    api_key: Optional[str] = None,
    json_mode: bool = False,
    temperature: float = 0.6,
    max_output_tokens: int = 1024,
    timeout_sec: Optional[int] = None,
) -> Optional[str]:
    """
    Calls Google Gemini REST generateContent endpoint across verified live Flash models.
    Supports text + images + video + audio via either `media_paths` or `image_paths`
    (100% backward-compatible). Automatically uses a 32s timeout when video/audio
    parts are included (14s default otherwise), and cleans up any Files API uploads.
    """
    key = (api_key or settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")).strip()
    if not key:
        return None

    combined_paths: List[str] = []
    if media_paths:
        combined_paths.extend(media_paths)
    if image_paths:
        combined_paths.extend(image_paths)

    parts: List[Dict[str, Any]] = [{"text": prompt}]
    uploaded_file_names: List[str] = []

    try:
        if combined_paths:
            media_parts, uploaded_file_names = build_media_parts(combined_paths, api_key=key)
            parts.extend(media_parts)

        has_av = _parts_contain_av(parts)
        if timeout_sec is None:
            effective_timeout = 90 if has_av else 24
        else:
            effective_timeout = max(timeout_sec, 90) if has_av else max(timeout_sec, 20)

        base_generation_config: Dict[str, Any] = {
            "temperature": temperature,
            "maxOutputTokens": max(max_output_tokens, 2048) if json_mode else max_output_tokens,
        }
        if json_mode:
            base_generation_config["responseMimeType"] = "application/json"
        if has_av:
            base_generation_config["mediaResolution"] = "MEDIA_RESOLUTION_LOW"

        candidates = get_candidate_models()
        for model_name in candidates:
            generation_config = dict(base_generation_config)
            if "gemini-3" in model_name and "lite" not in model_name:
                generation_config["thinkingConfig"] = {"thinkingLevel": "LOW"}

            payload: Dict[str, Any] = {
                "contents": [{"role": "user", "parts": parts}],
                "generationConfig": generation_config,
            }

            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={key}"
            try:
                resp = requests.post(url, json=payload, timeout=effective_timeout)
                if resp.status_code == 200:
                    data = resp.json()
                    cands = data.get("candidates") or []
                    if cands:
                        resp_parts = cands[0].get("content", {}).get("parts") or []
                        text_chunks = [
                            p.get("text", "")
                            for p in resp_parts
                            if isinstance(p, dict) and p.get("text") and not p.get("thought")
                        ]
                        text = "\n".join(text_chunks).strip()
                        if text:
                            return text
                    print(f"[Gemini '{model_name}' Notice]: Empty candidate payload")
                else:
                    try:
                        err_msg = resp.json().get("error", {}).get("message", resp.text[:160])
                    except Exception:
                        err_msg = resp.text[:160]
                    print(f"[Gemini '{model_name}' HTTP {resp.status_code}]: {_sanitize_error_text(err_msg, key)}")
            except Exception as err:
                print(f"[Gemini '{model_name}' Request Notice]: {_sanitize_error_text(err, key)}")

        return None
    finally:
        for fname in uploaded_file_names:
            _delete_gemini_file(fname, key)
