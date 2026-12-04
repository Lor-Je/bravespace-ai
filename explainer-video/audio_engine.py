"""
Audio & Timing Synthesis Engine for BraveSpace AI Explainer Video
1. Synthesizes crisp neural voiceover per scene via edge-tts.
2. Measures exact duration via ffprobe and calculates frame boundaries at 30 FPS.
3. Procedurally synthesizes a warm, cinematic ambient pad + soft transition chimes using numpy.
4. Mixes all audio stems into master_audio.wav using ffmpeg.
"""
import asyncio
import json
import os
import subprocess
import wave
from pathlib import Path
import numpy as np
import edge_tts

from storyboard import SCENES, FPS, VOICE_NAME, VOICE_RATE

BASE_DIR = Path(__file__).parent
AUDIO_DIR = BASE_DIR / "audio"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)


def get_duration(file_path: Path) -> float:
    res = subprocess.run(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(file_path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(res.stdout.strip())


async def synthesize_all_voices() -> list[dict]:
    timeline = []
    current_frame = 0

    for idx, scene in enumerate(SCENES):
        mp3_path = AUDIO_DIR / f"{idx:02d}_{scene['id']}.mp3"
        print(f"[TTS] Synthesizing scene {idx+1}/{len(SCENES)}: {scene['id']}...")
        comm = edge_tts.Communicate(scene["narration"], VOICE_NAME, rate=VOICE_RATE)
        await comm.save(str(mp3_path))

        voice_dur = get_duration(mp3_path)
        pad_before = scene.get("pad_before", 0.35)
        pad_after = scene.get("pad_after", 0.55)
        total_scene_dur = pad_before + voice_dur + pad_after
        scene_frames = int(round(total_scene_dur * FPS))
        actual_scene_dur = scene_frames / FPS

        start_sec = current_frame / FPS
        voice_start_sec = start_sec + pad_before

        timeline.append({
            "index": idx,
            "id": scene["id"],
            "step": scene["step"],
            "label": scene["label"],
            "title": scene["title"],
            "caption": scene["caption"],
            "audio_file": str(mp3_path),
            "voice_duration": voice_dur,
            "start_frame": current_frame,
            "end_frame": current_frame + scene_frames,
            "frame_count": scene_frames,
            "start_sec": start_sec,
            "voice_start_sec": voice_start_sec,
            "duration_sec": actual_scene_dur,
        })
        current_frame += scene_frames

    return timeline, current_frame


def generate_ambient_bed(out_path: Path, total_duration: float, sr: int = 44100):
    """
    Procedurally generates a warm, gentle lo-fi/cinematic chord pad in stereo (Cmaj9 -> Am9 -> Fmaj9 -> G6)
    so the explainer video feels polished without competing with the voiceover.
    """
    print(f"[Synth] Generating warm ambient music bed ({total_duration:.2f}s)...")
    n_samples = int(total_duration * sr)
    t = np.linspace(0, total_duration, n_samples, endpoint=False, dtype=np.float32)

    # 4-chord progression (each chord 4 seconds -> 16-second loop)
    chords = [
        [261.63, 329.63, 392.00, 493.88, 587.33],  # Cmaj9
        [220.00, 261.63, 329.63, 392.00, 493.88],  # Am9
        [174.61, 220.00, 261.63, 329.63, 392.00],  # Fmaj9
        [196.00, 246.94, 293.66, 329.63, 440.00],  # G6
    ]
    chord_len = 4.0
    cycle_len = chord_len * len(chords)

    left = np.zeros(n_samples, dtype=np.float32)
    right = np.zeros(n_samples, dtype=np.float32)

    for c_idx, freqs in enumerate(chords):
        # Smooth crossfaded mask for this chord slot across entire duration
        phase_t = np.mod(t, cycle_len)
        c_start = c_idx * chord_len
        c_end = (c_idx + 1) * chord_len

        # Compute soft raised-cosine envelope for each chord bar
        dist = np.minimum(
            np.abs(phase_t - (c_start + chord_len * 0.5)),
            cycle_len - np.abs(phase_t - (c_start + chord_len * 0.5)),
        )
        half_w = chord_len * 0.5 + 0.6
        env = np.clip(1.0 - (dist / half_w) ** 2, 0.0, 1.0)
        env = env * env

        for f_idx, f in enumerate(freqs):
            # Subtle stereo detune for lush pad feel
            detune = 0.0022 * ((f_idx % 3) - 1)
            tone_l = np.sin(2.0 * np.pi * (f * (1.0 - detune)) * t)
            tone_r = np.sin(2.0 * np.pi * (f * (1.0 + detune)) * t)
            # Soft warm harmonic (2nd partial at low weight)
            warm_l = 0.18 * np.sin(2.0 * np.pi * (f * 0.5) * t)
            warm_r = 0.18 * np.sin(2.0 * np.pi * (f * 0.5) * t)

            weight = 0.14 if f_idx < 3 else 0.08
            left += env * weight * (tone_l + warm_l)
            right += env * weight * (tone_r + warm_r)

    # Gentle LFO shimmer (0.25 Hz)
    shimmer = 0.85 + 0.15 * np.sin(2.0 * np.pi * 0.25 * t)
    left *= shimmer
    right *= shimmer

    # Global fade-in (1.5s) & fade-out (2.5s)
    fade_in = np.minimum(t / 1.5, 1.0)
    fade_out = np.minimum((total_duration - t) / 2.5, 1.0)
    master_env = np.clip(fade_in * fade_out, 0.0, 1.0)
    left *= master_env
    right *= master_env

    # Normalize softly so peak is around -18 dBFS (quiet background bed)
    peak = max(np.max(np.abs(left)), np.max(np.abs(right)), 1e-6)
    scale = 0.12 / peak
    stereo = np.stack([left * scale, right * scale], axis=1)
    pcm = np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16)

    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def generate_transition_chime(out_path: Path, sr: int = 44100):
    """Generates a gentle, airy glassy UI transition chime (~0.6s)."""
    dur = 0.65
    n = int(dur * sr)
    t = np.linspace(0, dur, n, endpoint=False, dtype=np.float32)
    env = np.exp(-6.5 * t) * np.minimum(t / 0.015, 1.0)
    sig = (
        0.5 * np.sin(2.0 * np.pi * 587.33 * t)
        + 0.35 * np.sin(2.0 * np.pi * 880.00 * t)
        + 0.15 * np.sin(2.0 * np.pi * 1174.66 * t)
    ) * env * 0.12
    pcm = np.clip(np.stack([sig, sig], axis=1) * 32767.0, -32767, 32767).astype(np.int16)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def mix_master_audio(timeline: list[dict], total_frames: int) -> Path:
    total_dur = total_frames / FPS
    bed_path = AUDIO_DIR / "ambient_bed.wav"
    chime_path = AUDIO_DIR / "chime.wav"
    master_wav = AUDIO_DIR / "master_audio.wav"

    generate_ambient_bed(bed_path, total_dur)
    generate_transition_chime(chime_path)

    # Build ffmpeg filter_complex to align every voice clip & transition chime accurately
    inputs = ["-i", str(bed_path), "-i", str(chime_path)]
    filter_parts = []
    mix_labels = ["[0:a]"]

    input_idx = 2
    for item in timeline:
        inputs.extend(["-i", item["audio_file"]])
        delay_ms = int(round(item["voice_start_sec"] * 1000))
        lbl = f"[v{item['index']}]"
        # Clean speech boost + delay
        filter_parts.append(
            f"[{input_idx}:a]aresample=44100,aformat=channel_layouts=stereo,"
            f"highpass=f=85,acompressor=threshold=-16dB:ratio=3:attack=5:release=80,"
            f"volume=1.35,adelay={delay_ms}|{delay_ms}{lbl}"
        )
        mix_labels.append(lbl)
        input_idx += 1

    # Add subtle transition chime at scenes 1..8 boundaries
    for item in timeline[1:]:
        delay_ms = int(round(item["start_sec"] * 1000))
        lbl = f"[c{item['index']}]"
        filter_parts.append(
            f"[1:a]volume=0.55,adelay={delay_ms}|{delay_ms}{lbl}"
        )
        mix_labels.append(lbl)

    mix_str = "".join(mix_labels) + f"amix=inputs={len(mix_labels)}:duration=first:normalize=0,alimiter=limit=0.92[out]"
    filter_complex = ";".join(filter_parts) + ";" + mix_str

    cmd = [
        "ffmpeg", "-y",
        *inputs,
        "-filter_complex", filter_complex,
        "-map", "[out]",
        "-t", f"{total_dur:.3f}",
        "-ar", "44100", "-ac", "2",
        str(master_wav),
    ]
    print("[FFmpeg] Mixing narration, ambient pad, and transition chimes...")
    subprocess.run(cmd, check=True, capture_output=True)
    return master_wav


def build_audio_and_timeline() -> tuple[list[dict], int, Path]:
    timeline, total_frames = asyncio.run(synthesize_all_voices())
    master_wav = mix_master_audio(timeline, total_frames)

    timeline_json = BASE_DIR / "timeline.json"
    with open(timeline_json, "w", encoding="utf-8") as f:
        json.dump(
            {
                "fps": FPS,
                "width": 1920,
                "height": 1080,
                "total_frames": total_frames,
                "total_duration": total_frames / FPS,
                "scenes": timeline,
            },
            f,
            indent=2,
        )
    print(f"[Timeline] Built {len(timeline)} scenes | {total_frames} frames | {total_frames / FPS:.2f}s total")
    return timeline, total_frames, master_wav


if __name__ == "__main__":
    build_audio_and_timeline()
