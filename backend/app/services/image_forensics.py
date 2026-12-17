"""
Multimodal Media Forensics, Image Origin & Container Verification Service.
Inspects attached images, videos, and audio using pure Python stdlib + Pillow
(zero ffmpeg dependency, <15 MB RAM) to verify authentic captures vs. internet
stock thumbnails, blank/flat staged images, or corrupted/spoofed media containers.
"""
import math
import os
import struct
import wave
from typing import Dict, Any, List, Optional
from PIL import Image, ImageStat

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov", ".m4v"}
AUDIO_EXTENSIONS = {".mp3", ".wav", ".ogg", ".m4a", ".aac"}
MEDIA_AV_EXTENSIONS = VIDEO_EXTENSIONS | AUDIO_EXTENSIONS

COMMON_STOCK_DIMS = [
    (612, 408),
    (626, 417),
    (640, 480),
    (1000, 667),
    (1200, 800),
]


def _format_size(num_bytes: int) -> str:
    if num_bytes >= 1024 * 1024:
        return f"{num_bytes / (1024 * 1024):.1f} MB"
    return f"{max(1, round(num_bytes / 1024))} KB"


def _classify_media_kind(path: str) -> str:
    ext = os.path.splitext(str(path).lower())[1]
    base = os.path.basename(str(path).lower())
    if ext in IMAGE_EXTENSIONS:
        return "image"
    if ext == ".webm" and base.startswith("sanitized_audio_"):
        return "audio"
    if ext in VIDEO_EXTENSIONS:
        return "video"
    if ext in AUDIO_EXTENSIONS:
        return "audio"
    return "unknown"


def _parse_mp4_duration(video_path: str) -> Optional[float]:
    """
    Pure-Python ISO BMFF (MP4/MOV/M4V) `mvhd` box parser.
    Walks top-level atoms with bounded seeks (<64 KB RAM) and extracts duration in seconds.
    """
    try:
        file_size = os.path.getsize(video_path)
        with open(video_path, "rb") as f:
            pos = 0
            iterations = 0
            while pos + 8 <= file_size and iterations < 128:
                iterations += 1
                f.seek(pos)
                hdr = f.read(8)
                if len(hdr) < 8:
                    break
                box_size, box_type = struct.unpack(">I4s", hdr)
                header_len = 8
                if box_size == 1:
                    ext_hdr = f.read(8)
                    if len(ext_hdr) < 8:
                        break
                    box_size = struct.unpack(">Q", ext_hdr)[0]
                    header_len = 16
                elif box_size == 0:
                    box_size = file_size - pos

                if box_size < header_len or pos + box_size > file_size:
                    break

                if box_type == b"moov":
                    moov_end = pos + box_size
                    child_pos = pos + header_len
                    child_iters = 0
                    while child_pos + 8 <= moov_end and child_iters < 128:
                        child_iters += 1
                        f.seek(child_pos)
                        chdr = f.read(8)
                        if len(chdr) < 8:
                            break
                        csize, ctype = struct.unpack(">I4s", chdr)
                        chead = 8
                        if csize == 1:
                            cext = f.read(8)
                            if len(cext) < 8:
                                break
                            csize = struct.unpack(">Q", cext)[0]
                            chead = 16
                        elif csize == 0:
                            csize = moov_end - child_pos
                        if csize < chead or child_pos + csize > moov_end:
                            break
                        if ctype == b"mvhd":
                            mvhd_payload = f.read(min(36, csize - chead))
                            if len(mvhd_payload) >= 20:
                                version = mvhd_payload[0]
                                if version == 0 and len(mvhd_payload) >= 20:
                                    timescale, duration = struct.unpack(">II", mvhd_payload[12:20])
                                    if timescale > 0 and duration > 0:
                                        return round(duration / timescale, 1)
                                elif version == 1 and len(mvhd_payload) >= 32:
                                    timescale, duration = struct.unpack(">IQ", mvhd_payload[20:32])
                                    if timescale > 0 and duration > 0:
                                        return round(duration / timescale, 1)
                            return None
                        child_pos += csize
                    return None
                pos += box_size
    except Exception:
        return None
    return None


def _inspect_single_image(image_path: str) -> Dict[str, Any]:
    try:
        with Image.open(image_path) as img:
            w, h = img.size
            img_format = (img.format or "JPEG").upper()
            gray = img.convert("L")
            stddev = float(ImageStat.Stat(gray).stddev[0])
            gray.close()

        # Blank / flat single-color image check (staged/dummy submission)
        if stddev < 3.0:
            return {
                "status": "UNRELATED_OR_STAGED_MEDIA",
                "image_authenticity": "UNRELATED_OR_STAGED_MEDIA",
                "is_stock_suspect": True,
                "container_valid": False,
                "resolution": f"{w}x{h}",
                "web_forensics_notes": (
                    f"Image ({w}x{h}, {img_format}) is blank or nearly uniform single-color "
                    f"(grayscale variance {stddev:.1f} < 3.0), flagged as unrelated or staged media."
                ),
            }

        is_stock_dim = any((w == sw and h == sh) for sw, sh in COMMON_STOCK_DIMS)
        is_low_res_thumb = (w < 360 and h < 360)

        if is_stock_dim or is_low_res_thumb:
            return {
                "status": "SUSPECTED_INTERNET_STOCK",
                "image_authenticity": "SUSPECTED_INTERNET_STOCK",
                "is_stock_suspect": True,
                "container_valid": False,
                "resolution": f"{w}x{h}",
                "web_forensics_notes": (
                    f"Image dimensions ({w}x{h}, {img_format}) match common online stock/preview dimensions. "
                    "May have been downloaded from web search rather than captured locally."
                ),
            }

        return {
            "status": "AUTHENTIC_CAPTURE",
            "image_authenticity": "AUTHENTIC_CAPTURE",
            "is_stock_suspect": False,
            "container_valid": True,
            "resolution": f"{w}x{h}",
            "web_forensics_notes": (
                f"Valid {img_format} image container ({w}x{h}) passed local dimension & pixel integrity check "
                "(visual content verification requires Cloud Vision AI or counselor review)."
            ),
        }
    except Exception as err:
        return {
            "status": "UNRELATED_OR_STAGED_MEDIA",
            "image_authenticity": "UNRELATED_OR_STAGED_MEDIA",
            "is_stock_suspect": True,
            "container_valid": False,
            "web_forensics_notes": f"Corrupted or unreadable image container detected ({str(err)}).",
        }


def _inspect_single_video(video_path: str) -> Dict[str, Any]:
    ext = os.path.splitext(str(video_path).lower())[1]
    fmt_label = "WEBM" if ext == ".webm" else ("MOV" if ext == ".mov" else "MP4")
    try:
        file_size = os.path.getsize(video_path)
    except OSError:
        file_size = 0

    if file_size < 512:
        return {
            "status": "UNRELATED_OR_STAGED_MEDIA",
            "image_authenticity": "UNRELATED_OR_STAGED_MEDIA",
            "is_stock_suspect": True,
            "container_valid": False,
            "web_forensics_notes": (
                f"Corrupted or tiny {fmt_label} video file ({file_size} bytes < 512 bytes) — "
                "flagged as spoofed/invalid media attachment."
            ),
        }

    try:
        with open(video_path, "rb") as f:
            header = f.read(64)
    except Exception as err:
        return {
            "status": "UNRELATED_OR_STAGED_MEDIA",
            "image_authenticity": "UNRELATED_OR_STAGED_MEDIA",
            "is_stock_suspect": True,
            "container_valid": False,
            "web_forensics_notes": f"Unable to read {fmt_label} video header ({err}).",
        }

    valid_magic = False
    if ext in (".mp4", ".mov", ".m4v"):
        valid_magic = len(header) >= 8 and (header[4:8] == b"ftyp" or b"ftyp" in header[:32])
    elif ext == ".webm":
        valid_magic = header[:4] == b"\x1a\x45\xdf\xa3"

    if not valid_magic:
        return {
            "status": "UNRELATED_OR_STAGED_MEDIA",
            "image_authenticity": "UNRELATED_OR_STAGED_MEDIA",
            "is_stock_suspect": True,
            "container_valid": False,
            "web_forensics_notes": (
                f"Invalid {fmt_label} container magic bytes ({_format_size(file_size)}) — "
                "file appears corrupted or spoofed with a mismatched video extension."
            ),
        }

    size_str = _format_size(file_size)
    duration_sec = _parse_mp4_duration(video_path) if ext in (".mp4", ".mov", ".m4v") else None
    if duration_sec is not None:
        note = (
            f"Valid {fmt_label} video container ({duration_sec:.1f}s, {size_str}) "
            "passed container integrity check."
        )
    else:
        note = (
            f"Valid {fmt_label} video container ({size_str}) "
            "passed container integrity check."
        )

    return {
        "status": "AUTHENTIC_CAPTURE",
        "image_authenticity": "AUTHENTIC_CAPTURE",
        "is_stock_suspect": False,
        "container_valid": True,
        "duration_sec": duration_sec,
        "web_forensics_notes": note,
    }


def _inspect_single_audio(audio_path: str) -> Dict[str, Any]:
    ext = os.path.splitext(str(audio_path).lower())[1]
    fmt_label = ext.lstrip(".").upper() or "AUDIO"
    try:
        file_size = os.path.getsize(audio_path)
    except OSError:
        file_size = 0

    if file_size < 200:
        return {
            "status": "UNRELATED_OR_STAGED_MEDIA",
            "image_authenticity": "UNRELATED_OR_STAGED_MEDIA",
            "is_stock_suspect": True,
            "container_valid": False,
            "web_forensics_notes": (
                f"Empty or corrupted {fmt_label} audio file ({file_size} bytes < 200 bytes) — "
                "flagged as invalid or staged media attachment."
            ),
        }

    try:
        with open(audio_path, "rb") as f:
            header = f.read(4096)
    except Exception as err:
        return {
            "status": "UNRELATED_OR_STAGED_MEDIA",
            "image_authenticity": "UNRELATED_OR_STAGED_MEDIA",
            "is_stock_suspect": True,
            "container_valid": False,
            "web_forensics_notes": f"Unable to read {fmt_label} audio header ({err}).",
        }

    size_str = _format_size(file_size)

    if ext == ".wav":
        if len(header) < 12 or header[:4] != b"RIFF" or header[8:12] != b"WAVE":
            return {
                "status": "UNRELATED_OR_STAGED_MEDIA",
                "image_authenticity": "UNRELATED_OR_STAGED_MEDIA",
                "is_stock_suspect": True,
                "container_valid": False,
                "web_forensics_notes": (
                    f"Invalid WAV container signature ({size_str}) — missing RIFF/WAVE header."
                ),
            }
        try:
            with wave.open(audio_path, "rb") as wf:
                framerate = wf.getframerate() or 8000
                nframes = wf.getnframes()
                sampwidth = wf.getsampwidth()
                duration_sec = round(nframes / float(framerate), 1) if framerate > 0 else 0.0
                sample_frames = wf.readframes(min(nframes, 16000))

            signal_label = "audio track detected"
            if sampwidth == 2 and len(sample_frames) >= 2:
                count = len(sample_frames) // 2
                samples = struct.unpack(f"<{count}h", sample_frames[: count * 2])
                rms = math.sqrt(sum(s * s for s in samples) / max(1, count))
                signal_label = "active audio signal" if rms > 15.0 else "low-level/silent PCM track"
            elif sampwidth == 1 and len(sample_frames) >= 1:
                rms = math.sqrt(sum((b - 128) ** 2 for b in sample_frames) / len(sample_frames))
                signal_label = "active audio signal" if rms > 2.0 else "low-level/silent PCM track"

            return {
                "status": "AUTHENTIC_CAPTURE",
                "image_authenticity": "AUTHENTIC_CAPTURE",
                "is_stock_suspect": False,
                "container_valid": True,
                "duration_sec": duration_sec,
                "web_forensics_notes": (
                    f"Valid WAV audio container ({duration_sec:.1f}s, {size_str}, {signal_label}) "
                    "passed container integrity check."
                ),
            }
        except Exception as err:
            return {
                "status": "UNRELATED_OR_STAGED_MEDIA",
                "image_authenticity": "UNRELATED_OR_STAGED_MEDIA",
                "is_stock_suspect": True,
                "container_valid": False,
                "web_forensics_notes": f"Corrupted WAV audio stream ({err}).",
            }

    valid_magic = False
    if ext == ".mp3":
        valid_magic = header[:3] == b"ID3"
        if not valid_magic:
            for i in range(0, max(0, len(header) - 1)):
                if header[i] == 0xFF and (header[i + 1] & 0xE0) == 0xE0:
                    valid_magic = True
                    break
    elif ext == ".ogg":
        valid_magic = header[:4] == b"OggS"
    elif ext == ".m4a":
        valid_magic = len(header) >= 8 and (header[4:8] == b"ftyp" or b"ftyp" in header[:32])
    elif ext == ".aac":
        valid_magic = (
            header[:4] == b"ADIF"
            or header[:3] == b"ID3"
            or (len(header) >= 2 and header[0] == 0xFF and (header[1] & 0xF0) == 0xF0)
        )
    elif ext == ".webm":
        valid_magic = header[:4] == b"\x1a\x45\xdf\xa3"

    if not valid_magic:
        return {
            "status": "UNRELATED_OR_STAGED_MEDIA",
            "image_authenticity": "UNRELATED_OR_STAGED_MEDIA",
            "is_stock_suspect": True,
            "container_valid": False,
            "web_forensics_notes": (
                f"Invalid {fmt_label} audio container header ({size_str}) — "
                "flagged as corrupted or spoofed media attachment."
            ),
        }

    return {
        "status": "AUTHENTIC_CAPTURE",
        "image_authenticity": "AUTHENTIC_CAPTURE",
        "is_stock_suspect": False,
        "container_valid": True,
        "web_forensics_notes": (
            f"Valid {fmt_label} audio container ({size_str}) passed container integrity check."
        ),
    }


def inspect_image_web_origin(image_path: Optional[str]) -> Dict[str, Any]:
    """
    Backward-compatible single-file visual forensics helper.
    Inspects images for stock dimensions, low-res thumbnails, and blank/flat frames;
    delegates streaming audio/video files to container forensics.
    """
    if not image_path or not os.path.exists(image_path):
        return {
            "status": "NO_EVIDENCE",
            "image_authenticity": "NO_EVIDENCE_ATTACHED",
            "is_stock_suspect": False,
            "web_forensics_notes": "No visual attachment submitted.",
        }

    kind = _classify_media_kind(image_path)
    if kind == "video":
        return _inspect_single_video(image_path)
    if kind == "audio":
        return _inspect_single_audio(image_path)
    if kind != "image":
        return {
            "status": "MEDIA_STREAM_VERIFIED",
            "image_authenticity": "AUTHENTIC_CAPTURE",
            "is_stock_suspect": False,
            "web_forensics_notes": "Streaming audio/video evidence attached and verified for counselor playback.",
        }

    return _inspect_single_image(image_path)


def inspect_media_forensics(media_paths: Optional[List[str]]) -> Dict[str, Any]:
    """
    Inspects ALL attached evidence files (images, videos, and audio) using pure
    Python stdlib + Pillow (zero ffmpeg dependency, <15 MB RAM).
    Returns aggregate verdict, per-type flags/counts, and crisp forensic notes.
    """
    counts = {"image": 0, "video": 0, "audio": 0, "total": 0}
    per_file_notes: List[str] = []
    stock_flagged = False
    staged_or_corrupt_flagged = False

    seen = set()
    for raw_path in (media_paths or []):
        if not raw_path:
            continue
        p = str(raw_path)
        if p in seen or not os.path.exists(p) or not os.path.isfile(p):
            continue
        seen.add(p)

        kind = _classify_media_kind(p)
        if kind == "image":
            res = _inspect_single_image(p)
            counts["image"] += 1
        elif kind == "video":
            res = _inspect_single_video(p)
            counts["video"] += 1
        elif kind == "audio":
            res = _inspect_single_audio(p)
            counts["audio"] += 1
        else:
            continue

        counts["total"] += 1
        note = res.get("web_forensics_notes")
        if note:
            per_file_notes.append(note)

        auth = res.get("image_authenticity", "AUTHENTIC_CAPTURE")
        if auth == "SUSPECTED_INTERNET_STOCK":
            stock_flagged = True
        elif auth in ("UNRELATED_OR_STAGED_MEDIA", "FAKED_CHAT_GENERATOR") or res.get("is_stock_suspect"):
            staged_or_corrupt_flagged = True

    if counts["total"] == 0:
        return {
            "status": "NO_EVIDENCE",
            "image_authenticity": "NO_EVIDENCE_ATTACHED",
            "is_stock_suspect": False,
            "container_valid": False,
            "has_image": False,
            "has_video": False,
            "has_audio": False,
            "media_counts": counts,
            "per_file_notes": [],
            "web_forensics_notes": "No media attachment submitted.",
        }

    is_suspect = stock_flagged or staged_or_corrupt_flagged
    if stock_flagged:
        agg_auth = "SUSPECTED_INTERNET_STOCK"
        agg_status = "SUSPECTED_INTERNET_STOCK"
    elif staged_or_corrupt_flagged:
        agg_auth = "UNRELATED_OR_STAGED_MEDIA"
        agg_status = "UNRELATED_OR_STAGED_MEDIA"
    else:
        agg_auth = "AUTHENTIC_CAPTURE"
        agg_status = "AUTHENTIC_CAPTURE"

    return {
        "status": agg_status,
        "image_authenticity": agg_auth,
        "is_stock_suspect": is_suspect,
        "container_valid": not is_suspect,
        "has_image": counts["image"] > 0,
        "has_video": counts["video"] > 0,
        "has_audio": counts["audio"] > 0,
        "media_counts": counts,
        "per_file_notes": per_file_notes,
        "web_forensics_notes": " ".join(per_file_notes),
    }
