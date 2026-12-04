"""
BraveSpace AI Programmatic Explainer Video Renderer (Parallel Scene-Chunk Engine)
1. Renders all 9 scenes in parallel across worker processes using Playwright Chromium (1920x1080 @ 30fps).
2. Streams MJPEG frames straight into per-scene FFmpeg workers (log to file -> zero pipe deadlock).
3. Concatenates all scene chunks losslessly + muxes master_audio.wav -> BraveSpace_AI_Explainer.mp4.
4. Extracts 1 keyframe per scene into preview_frames/ for visual QA.
"""
import concurrent.futures
import json
import subprocess
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_DIR = Path(__file__).parent
PROJECT_ROOT = BASE_DIR.parent
TIMELINE_PATH = BASE_DIR / "timeline.json"
SCENES_HTML = BASE_DIR / "scenes.html"
MASTER_AUDIO = BASE_DIR / "audio" / "master_audio.wav"
CHUNKS_DIR = BASE_DIR / "chunks"
PREVIEW_DIR = BASE_DIR / "preview_frames"
OUT_MP4 = PROJECT_ROOT / "BraveSpace_AI_Explainer.mp4"


def render_scene_worker(args: tuple) -> str:
    sc, tl_meta = args
    fps = tl_meta["fps"]
    width = tl_meta["width"]
    height = tl_meta["height"]
    total_frames = tl_meta["total_frames"]

    CHUNKS_DIR.mkdir(parents=True, exist_ok=True)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

    sc_id = sc["id"]
    idx = sc["index"]
    f_count = sc["frame_count"]
    start_frame = sc["start_frame"]
    step_str = sc["step"]
    label_str = sc["label"]
    caption_str = sc["caption"]

    chunk_mp4 = CHUNKS_DIR / f"{idx:02d}_{sc_id}.mp4"
    log_path = CHUNKS_DIR / f"{idx:02d}_{sc_id}.ffmpeg.log"
    preview_jpg = PREVIEW_DIR / f"{idx:02d}_{sc_id}.jpg"
    preview_target_frame = int(f_count * 0.72)

    ffmpeg_cmd = [
        "ffmpeg", "-y",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-framerate", str(fps),
        "-i", "-",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-r", str(fps),
        "-g", str(fps),
        "-video_track_timescale", "30000",
        str(chunk_mp4),
    ]

    t0 = time.time()
    print(f"[Worker {idx+1}/9] Starting scene '{sc_id}' ({f_count} frames)...", flush=True)

    with open(log_path, "w", encoding="utf-8") as log_f:
        ff_proc = subprocess.Popen(
            ffmpeg_cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.DEVNULL,
            stderr=log_f,
        )

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
            page.goto(SCENES_HTML.as_uri(), wait_until="load")

            for local_f in range(f_count):
                local_p = local_f / max(1, f_count - 1)
                global_p = (start_frame + local_f) / max(1, total_frames - 1)

                page.evaluate(
                    "([id, lp, gp, st, lb, cap]) => window.renderScene(id, lp, gp, st, lb, cap)",
                    [sc_id, local_p, global_p, step_str, label_str, caption_str],
                )
                jpg_bytes = page.screenshot(type="jpeg", quality=94, animations="disabled")
                ff_proc.stdin.write(jpg_bytes)

                if local_f == preview_target_frame:
                    preview_jpg.write_bytes(jpg_bytes)

            browser.close()

        ff_proc.stdin.close()
        ret = ff_proc.wait()
        if ret != 0:
            raise RuntimeError(f"FFmpeg failed on scene {sc_id}; inspect {log_path}")

    print(f"[Worker {idx+1}/9] Finished '{sc_id}' in {time.time() - t0:.1f}s -> {chunk_mp4.name}", flush=True)
    return str(chunk_mp4)


def build_contact_sheet():
    """Creates a 3x3 grid image of all 9 scene previews for visual inspection."""
    sheet_path = BASE_DIR / "contact_sheet.jpg"
    previews = sorted(PREVIEW_DIR.glob("*.jpg"))
    if len(previews) == 9:
        inputs = []
        for p in previews:
            inputs.extend(["-i", str(p)])
        cmd = [
            "ffmpeg", "-y",
            *inputs,
            "-filter_complex",
            "xstack=inputs=9:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0|0_h0+h3|w0_h0+h3|w0+w1_h0+h3,scale=1920:-1",
            "-q:v", "3",
            str(sheet_path),
        ]
        subprocess.run(cmd, check=True, capture_output=True)
        print(f"[QA] Built 3x3 scene contact sheet -> {sheet_path}", flush=True)


def render():
    if not TIMELINE_PATH.exists() or not MASTER_AUDIO.exists():
        print("[Init] Building audio & timeline first...", flush=True)
        from audio_engine import build_audio_and_timeline
        build_audio_and_timeline()

    with open(TIMELINE_PATH, "r", encoding="utf-8") as f:
        tl = json.load(f)

    scenes = tl["scenes"]
    t_all = time.time()
    print(f"[Render] Launching 4 parallel render workers for {len(scenes)} scenes ({tl['total_frames']} frames)...", flush=True)

    tasks = [(sc, tl) for sc in scenes]
    chunk_files = []
    with concurrent.futures.ProcessPoolExecutor(max_workers=4) as pool:
        for chunk_path in pool.map(render_scene_worker, tasks):
            chunk_files.append(chunk_path)

    # Write concat manifest
    concat_txt = CHUNKS_DIR / "concat.txt"
    with open(concat_txt, "w", encoding="utf-8") as cf:
        for cp in chunk_files:
            safe_path = Path(cp).resolve().as_posix()
            cf.write(f"file '{safe_path}'\n")

    print(f"[Mux] Concatenating 9 video chunks + mixing master_audio.wav -> {OUT_MP4.name}...", flush=True)
    mux_cmd = [
        "ffmpeg", "-y",
        "-f", "concat", "-safe", "0", "-i", str(concat_txt),
        "-i", str(MASTER_AUDIO),
        "-c:v", "copy",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest",
        "-movflags", "+faststart",
        str(OUT_MP4),
    ]
    subprocess.run(mux_cmd, check=True, capture_output=True)

    build_contact_sheet()

    size_mb = OUT_MP4.stat().st_size / (1024 * 1024)
    print(f"[Done] Rendered {OUT_MP4} ({size_mb:.2f} MB) in {time.time() - t_all:.1f}s!", flush=True)


if __name__ == "__main__":
    render()
