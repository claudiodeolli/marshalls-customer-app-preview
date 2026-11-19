// Learner profile and content suggestions.
//
// The profile is stored only in the browser: difficult words, error focus,
// segment scores and roleplay verdicts. The AI receives only an aggregated
// summary (no full sentences) to suggest videos and articles.

import { cleanText } from './roleplay.mjs';
import { FOCUS_KEYS, FOCUS_LABELS } from './focus.mjs';

export const PROFILE_VERSION = 1;
export const MAX_PROFILE_WORDS = 80;
export const MAX_SUGGESTIONS = 6;
const STOPWORDS = new Set(
  `the a an and or but if then than that this these those of to in on at for with from by as is are was were be been being it its it's i you he she we they me my your our their his her them us do does did have has had not no yes so just very really here there what who when where why how all any some more most other such only own same too can could will would should may might must`.split(
    /\s+/,
  ),
);

const WORD_CLEAN = /[^a-z0-9'-]/g;

function cleanWord(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(WORD_CLEAN, '')
    .replace(/^[-']+|[-']+$/g, '')
    .slice(0, 40);
}

function toCount(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return 0;
  return Math.min(99_999, Math.round(number));
}

export function emptyProfile() {
  return {
    version: PROFILE_VERSION,
    updatedAt: 0,
    words: {},
    focus: {},
    segments: { total: 0, low: 0, lastAccuracy: null },
    roleplay: { turns: 0, verdicts: { ok: 0, quase: 0, nao: 0 } },
    recommendations: { version: 2, at: 0, source: '', summary: '', items: [] },
  };
}

export function normalizeProfile(raw) {
  const base = emptyProfile();
  if (!raw || typeof raw !== 'object') return base;

  const words = {};
  const entries = raw.words && typeof raw.words === 'object' ? Object.entries(raw.words) : [];
  for (const [key, value] of entries) {
    const word = cleanText(value?.word || key, 40);
    const clean = cleanWord(word);
    if (!clean || clean.length < 2 || STOPWORDS.has(clean)) continue;
    const misses = toCount(value?.misses);
    if (!misses) continue;
    words[clean] = {
      word,
      misses,
      lastAt: Number(value?.lastAt) || 0,
    };
  }
  const ranked = Object.values(words)
    .sort((a, b) => b.misses - a.misses || b.lastAt - a.lastAt)
    .slice(0, MAX_PROFILE_WORDS);
  base.words = Object.fromEntries(ranked.map((item) => [cleanWord(item.word), item]));

  for (const key of FOCUS_KEYS) {
    const value = toCount(raw.focus?.[key]);
    if (value) base.focus[key] = value;
  }

  base.segments.total = toCount(raw.segments?.total);
  base.segments.low = Math.min(toCount(raw.segments?.low), base.segments.total);
  const accuracy = Number(raw.segments?.lastAccuracy);
  base.segments.lastAccuracy = Number.isFinite(accuracy)
    ? Math.max(0, Math.min(100, Math.round(accuracy)))
    : null;

  base.roleplay.turns = toCount(raw.roleplay?.turns);
  for (const verdict of ['ok', 'quase', 'nao']) {
    base.roleplay.verdicts[verdict] = toCount(raw.roleplay?.verdicts?.[verdict]);
  }

  base.updatedAt = Number(raw.updatedAt) || 0;
  base.recommendations = normalizeStoredRecommendations(raw.recommendations);
  return base;
}

function normalizeStoredRecommendations(value) {
  const base = { version: 2, at: 0, source: '', summary: '', items: [] };
  if (!value || typeof value !== 'object') return base;
  const normalized = normalizeSuggestions(value);
  if (!normalized) return base;
  return {
    version: Number(value.version) || 0,
    at: Number(value.at) || 0,
    source: value.source === 'ai' ? 'ai' : 'local',
    summary: normalized.summary,
    items: normalized.items,
  };
}

/** Records a missed reference word, ignoring stopwords and duplicates. */
export function recordWordMiss(profile, word, now = Date.now()) {
  const clean = cleanWord(word);
  if (!clean || clean.length < 2 || STOPWORDS.has(clean)) return false;
  const current = profile.words[clean];
  const display = String(word ?? '')
    .replace(/[^A-Za-z0-9'-]/g, '')
    .trim();
  profile.words[clean] = {
    word: display || clean,
    misses: (current?.misses || 0) + 1,
    lastAt: now,
  };
  const ranked = Object.values(profile.words)
    .sort((a, b) => b.misses - a.misses || b.lastAt - a.lastAt)
    .slice(0, MAX_PROFILE_WORDS);
  profile.words = Object.fromEntries(ranked.map((item) => [cleanWord(item.word), item]));
  profile.updatedAt = now;
  return true;
}

export function recordSegmentScore(profile, { accuracy, low = 60 } = {}, now = Date.now()) {
  const value = Number(accuracy);
  if (!Number.isFinite(value)) return false;
  profile.segments.total += 1;
  if (value < low) profile.segments.low += 1;
  profile.segments.lastAccuracy = Math.max(0, Math.min(100, Math.round(value)));
  profile.updatedAt = now;
  return true;
}

export function recordRoleplayTurn(profile, { verdict = null } = {}, now = Date.now()) {
  profile.roleplay.turns += 1;
  if (verdict && profile.roleplay.verdicts[verdict] !== undefined) {
    profile.roleplay.verdicts[verdict] += 1;
  }
  profile.updatedAt = now;
  return true;
}

export function recordCoachFocus(profile, { focus = [], verdict = null } = {}, now = Date.now()) {
  let changed = false;
  for (const key of Array.isArray(focus) ? focus : []) {
    if (!FOCUS_KEYS.includes(key)) continue;
    profile.focus[key] = (profile.focus[key] || 0) + 1;
    changed = true;
  }
  if (verdict && profile.roleplay.verdicts[verdict] !== undefined) {
    profile.roleplay.verdicts[verdict] += 1;
    changed = true;
  }
  if (changed) profile.updatedAt = now;
  return changed;
}

export function profileWords(profile, limit = 8) {
  return Object.values(profile?.words || {})
    .sort((a, b) => b.misses - a.misses || b.lastAt - a.lastAt)
    .slice(0, limit);
}

export function profileFocus(profile, limit = 5) {
  return FOCUS_KEYS.filter((key) => profile?.focus?.[key])
    .map((key) => ({ key, label: FOCUS_LABELS[key], count: profile.focus[key] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function hasProfileData(profile) {
  return Boolean(
    Object.keys(profile?.words || {}).length ||
      profileFocus(profile).length ||
      profile?.roleplay?.turns ||
      profile?.segments?.total,
  );
}

/** Aggregated view sent to the AI: no sentences, no ids, no timestamps. */
export function profileSummary(profile, { maxWords = 8 } = {}) {
  return {
    words: profileWords(profile, maxWords).map((item) => ({
      word: item.word,
      misses: item.misses,
    })),
    focus: Object.fromEntries(profileFocus(profile).map((item) => [item.key, item.count])),
    segments: {
      total: profile?.segments?.total || 0,
      low: profile?.segments?.low || 0,
      lastAccuracy: profile?.segments?.lastAccuracy ?? null,
    },
    roleplay: {
      turns: profile?.roleplay?.turns || 0,
      verdicts: { ...(profile?.roleplay?.verdicts || {}) },
    },
  };
}

export function sanitizeProfileInput(value) {
  if (!value || typeof value !== 'object') return null;
  const words = (Array.isArray(value.words) ? value.words : [])
    .map((item) => ({
      word: cleanText(item?.word, 40),
      misses: toCount(item?.misses),
    }))
    .filter((item) => item.word && item.misses)
    .slice(0, 12);
  const focus = {};
  for (const key of FOCUS_KEYS) {
    const count = toCount(value.focus?.[key]);
    if (count) focus[key] = count;
  }
  const total = toCount(value.segments?.total);
  const low = Math.min(toCount(value.segments?.low), total);
  const accuracy = Number(value.segments?.lastAccuracy);
  const verdicts = {};
  for (const key of ['ok', 'quase', 'nao']) {
    const count = toCount(value.roleplay?.verdicts?.[key]);
    if (count) verdicts[key] = count;
  }
  const turns = toCount(value.roleplay?.turns);
  if (!words.length && !Object.keys(focus).length && !total && !turns) return null;
  return {
    words,
    focus,
    segments: {
      total,
      low,
      lastAccuracy: Number.isFinite(accuracy) ? Math.max(0, Math.min(100, Math.round(accuracy))) : null,
    },
    roleplay: { turns, verdicts },
  };
}

export function normalizeSuggestions(value) {
  if (!value || typeof value !== 'object') return null;
  const seen = new Set();
  const items = (Array.isArray(value.items) ? value.items : [])
    .map((item) => {
      const url = /^https:\/\//.test(String(item?.url || ''))
        ? String(item.url).slice(0, 500)
        : '';
      return {
        kind: item?.kind === 'video' ? 'video' : 'article',
        title: cleanText(item?.title, 90),
        query: cleanText(item?.query, 140),
        source: cleanText(item?.source, 60),
        reason: cleanText(item?.reason, 200),
        url,
        resolved: item?.resolved === true && Boolean(url),
        thumbnail: /^https:\/\//.test(String(item?.thumbnail || ''))
          ? String(item.thumbnail).slice(0, 500)
          : '',
      };
    })
    .filter((item) => {
      if (!item.title || !item.query) return false;
      const key = item.query.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_SUGGESTIONS);
  if (!items.length) return null;
  return {
    summary: cleanText(value.summary, 240),
    items,
  };
}

export function contentSearchUrl(item) {
  const query = cleanText(item?.query || item?.title, 160);
  if (!query) return '';
  if (item?.kind === 'video') {
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  }
  const source = cleanText(item?.source, 40);
  const term = source ? `${query} ${source}` : `${query} English article`;
  return `https://duckduckgo.com/?q=${encodeURIComponent(term)}`;
}

/** Suggestions that work offline, built only from the local profile. */
export function localSuggestions(profile) {
  const words = profileWords(profile, 3);
  const focus = profileFocus(profile, 2);
  const items = [];
  for (const item of words) {
    items.push({
      kind: 'video',
      title: `Ouvir “${item.word}” em contexto`,
      query: `English lesson ${item.word} pronunciation examples`,
      source: 'YouTube',
      reason: `Você errou “${item.word}” ${item.misses}x. Ouça a palavra em frases reais.`,
    });
  }
  for (const item of focus) {
    items.push({
      kind: 'article',
      title: `Praticar ${item.label}`,
      query:
        item.key === 'grammar'
          ? 'English grammar'
          : item.key === 'spelling'
            ? 'English orthography'
            : item.key === 'word_order'
              ? 'English word order'
              : item.key === 'naturalness'
                ? 'English idioms'
                : 'English vocabulary',
      source: 'Wikipedia',
      reason: `Seu foco recente foi ${item.label} (${item.count}x).`,
    });
  }
  if (!items.length) return null;
  return {
    summary: 'Sugestões montadas com o seu perfil local.',
    items: items.slice(0, MAX_SUGGESTIONS),
  };
}
