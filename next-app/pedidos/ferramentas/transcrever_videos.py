"""Transcribe every client call recording that has no transcript yet.

For each video in the videos folder (default D:/Freela/videos) without a
matching .txt, writes:
  <name>.txt          one line per spoken segment, "[m:ss-m:ss] text"
  <name>-quadros/     one frame every FRAME_INTERVAL_SECONDS, named q_mmss.jpg

The client points at the screen while talking ("isso aqui"), so the frames
are needed to know what each sentence refers to.

Usage: python transcrever_videos.py [videos_folder]
Needs: pip install faster-whisper av numpy
"""

import sys
from pathlib import Path

import av
import numpy as np
from faster_whisper import WhisperModel

DEFAULT_VIDEOS_FOLDER = Path("D:/Freela/videos")
VIDEO_EXTENSIONS = {".mp4", ".mkv", ".mov"}
FRAME_INTERVAL_SECONDS = 5.0
SAMPLE_RATE = 16000
WHISPER_MODEL = "small"


def format_time(seconds: float) -> str:
    return f"{int(seconds // 60)}:{int(seconds % 60):02d}"


def read_mono_audio(video_path: Path) -> np.ndarray:
    container = av.open(str(video_path))
    resampler = av.AudioResampler(format="s16", layout="mono", rate=SAMPLE_RATE)
    chunks = []
    for frame in container.decode(audio=0):
        chunks.extend(chunk.to_ndarray().reshape(-1) for chunk in resampler.resample(frame))
    chunks.extend(chunk.to_ndarray().reshape(-1) for chunk in resampler.resample(None))
    return np.concatenate(chunks).astype(np.float32) / 32768.0


def write_transcript(video_path: Path, model: WhisperModel) -> None:
    segments, _ = model.transcribe(read_mono_audio(video_path), language="pt", vad_filter=True, beam_size=5)
    lines = [f"[{format_time(s.start)}-{format_time(s.end)}] {s.text.strip()}" for s in segments]
    video_path.with_suffix(".txt").write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_frames(video_path: Path) -> None:
    frames_folder = video_path.with_name(f"{video_path.stem}-quadros")
    frames_folder.mkdir(exist_ok=True)
    container = av.open(str(video_path))
    stream = container.streams.video[0]
    next_capture = 0.0
    for frame in container.decode(stream):
        if frame.time is None or frame.time < next_capture:
            continue
        minutes, seconds = divmod(int(frame.time), 60)
        frame.to_image().save(frames_folder / f"q_{minutes:02d}{seconds:02d}.jpg", quality=75)
        next_capture += FRAME_INTERVAL_SECONDS


def videos_without_transcript(folder: Path) -> list[Path]:
    videos = [p for p in folder.iterdir() if p.suffix.lower() in VIDEO_EXTENSIONS]
    return sorted(p for p in videos if not p.with_suffix(".txt").exists())


def main() -> None:
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_VIDEOS_FOLDER
    pending = videos_without_transcript(folder)
    if not pending:
        print("Nenhum vídeo novo para transcrever.")
        return
    model = WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")
    for video_path in pending:
        print(f"Transcrevendo {video_path.name}...", flush=True)
        write_transcript(video_path, model)
        write_frames(video_path)
        print(f"  ok: {video_path.with_suffix('.txt').name}", flush=True)


if __name__ == "__main__":
    main()
