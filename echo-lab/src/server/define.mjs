// English definitions for Anki cards.
//
// The Free Dictionary API (dictionaryapi.dev) needs no key and returns
// definitions, part of speech and a phonetic hint. Any failure returns null so
// the card can fall back to its context instead of a broken answer. Results are
// cached, including "not found", so a single word is looked up at most once.

import { cleanText } from '../shared/roleplay.mjs';

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const CACHE_LIMIT = 600;
const TIMEOUT_MS = 8000;
const SOURCE = 'dictionaryapi.dev';

const cache = new Map();

export function clearDefineCache() {
  cache.clear();
}

export function defineConfig(env = process.env) {
  return {
    baseUrl: String(
      env.ECHO_DEFINE_URL || 'https://api.dictionaryapi.dev/api/v2/entries/en',
    ).trim(),
  };
}

export function normalizeWordInput(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z' -]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

function readCache(word) {
  const entry = cache.get(word);
  if (!entry) return undefined;
  if (Date.now() - entry.at > CACHE_TTL_MS) {
    cache.delete(word);
    return undefined;
  }
  return entry.value;
}

function writeCache(word, value) {
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(word, { at: Date.now(), value });
}

function stripMarkup(value, maxChars) {
  return cleanText(String(value ?? '').replace(/<[^>]*>/g, ' '), maxChars);
}

function pickPhonetic(entry) {
  if (typeof entry?.phonetic === 'string' && entry.phonetic.trim()) {
    return stripMarkup(entry.phonetic, 40);
  }
  const list = Array.isArray(entry?.phonetics) ? entry.phonetics : [];
  const found = list.find((item) => typeof item?.text === 'string' && item.text.trim());
  return found ? stripMarkup(found.text, 40) : '';
}

function pickDefinition(entry) {
  const meanings = Array.isArray(entry?.meanings) ? entry.meanings : [];
  for (const meaning of meanings) {
    const definitions = Array.isArray(meaning?.definitions) ? meaning.definitions : [];
    const match = definitions.find(
      (item) => typeof item?.definition === 'string' && item.definition.trim(),
    );
    if (match) {
      return {
        definition: stripMarkup(match.definition, 320),
        partOfSpeech: stripMarkup(meaning.partOfSpeech, 24).toLowerCase(),
        example: stripMarkup(match.example, 200),
      };
    }
  }
  return null;
}

/**
 * Look up the main English definition of a word. Returns null when the word is
 * empty, unknown or the lookup fails.
 */
export async function fetchDefinition(
  word,
  config = defineConfig(),
  fetchImpl = globalThis.fetch,
) {
  const clean = normalizeWordInput(word);
  if (!clean) return null;

  const cached = readCache(clean);
  if (cached !== undefined) return cached;

  const prefix = String(config?.baseUrl || '').replace(/\/+$/, '');
  if (!prefix) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let data = null;
  let status = 0;
  try {
    const response = await fetchImpl(
      `${prefix}/${encodeURIComponent(clean)}`,
      {
        headers: {
          accept: 'application/json',
          'user-agent': 'EchoLab/1.0 (local study app)',
        },
        signal: controller.signal,
      },
    );
    status = response?.status || 0;
    if (response?.ok) data = await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }

  if (status === 404) {
    writeCache(clean, null);
    return null;
  }

  const entry = Array.isArray(data) ? data[0] : null;
  const picked = pickDefinition(entry);
  if (!picked || !picked.definition) {
    if (status >= 400) return null;
    writeCache(clean, null);
    return null;
  }

  const result = {
    word: stripMarkup(entry?.word, 60) || clean,
    definition: picked.definition,
    partOfSpeech: picked.partOfSpeech,
    phonetic: pickPhonetic(entry),
    example: picked.example,
    source: SOURCE,
  };
  writeCache(clean, result);
  return result;
}
