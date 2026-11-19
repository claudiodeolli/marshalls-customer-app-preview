// Kokoro-82M text-to-speech (Apache 2.0).
//
// Runs locally on Node through kokoro-js/ONNX Runtime (CPU by default). The
// model is loaded lazily and kept in memory; generated WAV files are cached on
// disk by text + voice + speed. If kokoro-js is not installed (or the model
// cannot load), the API answers 503 and the client falls back to the browser
// speech synthesis.

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DEFAULT_CACHE_DIR = path.join(ROOT, '.cache', 'tts');
const DEFAULT_CACHE_HOME = path.join(ROOT, '.cache', 'huggingface');
const MAX_TEXT = 420;
const MAX_CACHE_FILES = 600;

let enginePromise = null;
let engineStatus = 'idle';
let engineError = '';
let engineOverride = null;
const pending = { high: [], low: [] };
let draining = false;

function normalizeText(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT);
}

function normalizeVoice(value) {
  const clean = String(value || '').trim().toLowerCase();
  return /^[a-z]{2}_[a-z0-9]+$/.test(clean) ? clean : '';
}

function normalizeSpeed(value, fallback = 1) {
  const speed = Number(value);
  if (!Number.isFinite(speed)) return fallback;
  return Math.min(1.6, Math.max(0.5, Math.round(speed * 100) / 100));
}

export function ttsConfig(env = process.env) {
  const disabled = env.ECHO_TTS === 'off' || env.ECHO_TTS === '0';
  return {
    enabled: !disabled,
    model: env.ECHO_TTS_MODEL || 'onnx-community/Kokoro-82M-v1.0-ONNX',
    voice: normalizeVoice(env.ECHO_TTS_VOICE) || 'af_heart',
    dtype: env.ECHO_TTS_DTYPE || 'q8',
    device: env.ECHO_TTS_DEVICE || 'cpu',
    cacheDir: env.ECHO_TTS_CACHE || DEFAULT_CACHE_DIR,
    cacheHome: env.HF_HOME || DEFAULT_CACHE_HOME,
  };
}

export function ttsCacheKey({ text, voice, speed }) {
  return crypto
    .createHash('sha1')
    .update(`${voice}|${speed}|${text}`)
    .digest('hex');
}

export function ttsStatus() {
  const config = ttsConfig();
  return {
    enabled: config.enabled,
    status: engineStatus,
    error: engineError,
    model: config.model,
    voice: config.voice,
    dtype: config.dtype,
  };
}

export function __setTtsEngineForTests(engine) {
  engineOverride = engine;
  enginePromise = null;
  engineStatus = engine ? 'ready' : 'idle';
  engineError = '';
}

export function __resetTtsForTests() {
  engineOverride = null;
  enginePromise = null;
  engineStatus = 'idle';
  engineError = '';
  pending.high.length = 0;
  pending.low.length = 0;
  draining = false;
}

async function fileExists(file) {
  try {
    return (await fs.stat(file)).isFile();
  } catch {
    return false;
  }
}

async function getEngine(config) {
  if (engineOverride) return engineOverride;
  if (!config.enabled) {
    engineStatus = 'disabled';
    return null;
  }
  if (enginePromise) return enginePromise;
  engineStatus = 'loading';
  enginePromise = (async () => {
    process.env.HF_HOME = config.cacheHome;
    process.env.TRANSFORMERS_CACHE = config.cacheHome;
    const { env } = await import('@huggingface/transformers');
    env.cacheDir = config.cacheHome;
    env.allowLocalModels = true;
    env.allowRemoteModels = true;
    const { KokoroTTS } = await import('kokoro-js');
    const tts = await KokoroTTS.from_pretrained(config.model, {
      dtype: config.dtype,
      device: config.device,
    });
    engineStatus = 'ready';
    return tts;
  })().catch((error) => {
    engineStatus = 'error';
    engineError = String(error?.message || error).slice(0, 300);
    enginePromise = null;
    throw error;
  });
  return enginePromise;
}

function enqueue(task, priority = 'high') {
  return new Promise((resolve, reject) => {
    const item = { task, resolve, reject };
    if (priority === 'low') pending.low.push(item);
    else pending.high.push(item);
    void drainQueue();
  });
}

async function drainQueue() {
  if (draining) return;
  draining = true;
  try {
    while (pending.high.length || pending.low.length) {
      // On-demand playback always jumps ahead of background prefetches.
      const item = pending.high.shift() || pending.low.shift();
      try {
        item.resolve(await item.task());
      } catch (error) {
        item.reject(error);
      }
    }
  } finally {
    draining = false;
  }
}

async function pruneCache(dir) {
  let names = [];
  try {
    names = (await fs.readdir(dir)).filter((name) => name.endsWith('.wav'));
  } catch {
    return;
  }
  if (names.length <= MAX_CACHE_FILES) return;
  const entries = await Promise.all(
    names.map(async (name) => {
      const file = path.join(dir, name);
      try {
        return { file, at: (await fs.stat(file)).mtimeMs };
      } catch {
        return null;
      }
    }),
  );
  entries
    .filter(Boolean)
    .sort((a, b) => a.at - b.at)
    .slice(0, Math.max(0, names.length - MAX_CACHE_FILES))
    .forEach((entry) => {
      fs.unlink(entry.file).catch(() => {});
    });
}

export async function warmTts(config = ttsConfig(), logger = console) {
  if (!config.enabled) return false;
  try {
    await getEngine(config);
    logger.log?.(
      `[tts] Kokoro ready (${config.voice}, ${config.dtype}, ${config.device})`,
    );
    return true;
  } catch {
    logger.warn?.(`[tts] Kokoro unavailable: ${engineError}`);
    return false;
  }
}

/**
 * Synthesizes a short text and returns the cached file. Returns null when TTS
 * is disabled or unavailable.
 */
export async function synthesizeSpeech(text, options = {}) {
  const base = ttsConfig();
  const config = { ...base, ...options };
  const clean = normalizeText(text);
  if (!clean) return null;
  const voice = normalizeVoice(options.voice) || base.voice;
  const speed = normalizeSpeed(options.speed, 1);
  const prefetch = Boolean(options.prefetch);
  const key = ttsCacheKey({ text: clean, voice, speed });
  const file = path.join(config.cacheDir, `${key}.wav`);
  if (await fileExists(file)) {
    return { file, key, voice, speed, text: clean, cached: true };
  }

  const engine = await getEngine(config);
  if (!engine) return null;
  let audio;
  try {
    audio = await enqueue(
      () => engine.generate(clean, { voice, speed }),
      prefetch ? 'low' : 'high',
    );
  } catch (error) {
    if (voice !== base.voice) {
      audio = await enqueue(
        () => engine.generate(clean, { voice: base.voice, speed }),
        prefetch ? 'low' : 'high',
      );
    } else {
      throw error;
    }
  }
  const wav = Buffer.from(audio.toWav());
  if (!wav.length) return null;
  await fs.mkdir(config.cacheDir, { recursive: true });
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(temp, wav);
  await fs.rename(temp, file);
  pruneCache(config.cacheDir);
  return { file, key, voice, speed, text: clean, cached: false };
}
