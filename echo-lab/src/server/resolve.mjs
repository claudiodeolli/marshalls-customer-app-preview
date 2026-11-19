// Resolves suggested content into exact links.
//
// Videos: YouTube Data API v3 search.list (needs ECHO_YOUTUBE_KEY with the
// YouTube Data API enabled). Articles: Wikipedia search API (no key).
// Both are cached for a day; any failure returns null so the client can fall
// back to a search link instead of showing a broken URL.

import { cleanText } from '../shared/roleplay.mjs';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_LIMIT = 300;
const VIDEO_SEARCHES_PER_REQUEST = 3;

const cache = new Map();

function cacheKey(scope, query) {
  return `${scope}:${String(query).trim().toLowerCase()}`;
}

function readCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function writeCache(key, value) {
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), value });
}

export function clearResolveCache() {
  cache.clear();
}

export function resolveConfig(env = process.env) {
  return {
    youtubeKey: String(
      env.ECHO_YOUTUBE_KEY || env.ECHO_AI_KEY || env.GEMINI_API_KEY || '',
    ).trim(),
    fallback: env.ECHO_YOUTUBE_FALLBACK !== 'off',
  };
}

async function fetchText(url, { headers = {}, timeoutMs = 8000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { headers, signal: controller.signal });
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(url, { headers = {}, timeoutMs = 8000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { headers, signal: controller.signal });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveVideoFallback(search) {
  const url = new URL('https://www.youtube.com/results');
  url.searchParams.set('search_query', search);
  // EgIQAQ%3D%3D restricts the result page to videos.
  url.searchParams.set('sp', 'EgIQAQ%3D%3D');
  const html = await fetchText(url, {
    headers: {
      accept: 'text/html,application/xhtml+xml',
      'accept-language': 'en-US,en;q=0.9',
      'user-agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    },
  });
  if (!html) return null;
  const match = html.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
  if (!match) return null;
  const videoId = match[1];
  const index = html.indexOf(`"videoId":"${videoId}"`);
  const chunk = index >= 0 ? html.slice(index, index + 4000) : '';
  const unescape = (value) =>
    String(value || '')
      .replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\');
  const title = cleanText(
    unescape(chunk.match(/"title":\{"runs":\[\{"text":"((?:\\.|[^"\\])*)"/)?.[1] || ''),
    90,
  );
  const source =
    cleanText(
      unescape(
        chunk.match(/"ownerText":\{"runs":\[\{"text":"((?:\\.|[^"\\])*)"/)?.[1] || '',
      ),
      60,
    ) || 'YouTube';
  return {
    url: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
    title,
    source,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
  };
}

export async function resolveVideo(query, config = resolveConfig()) {
  const search = cleanText(query, 140);
  if (!search) return null;
  const key = cacheKey('video', search);
  const cached = readCache(key);
  if (cached) return cached;

  let found = null;
  if (config.youtubeKey) {
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.searchParams.set('part', 'snippet');
    url.searchParams.set('type', 'video');
    url.searchParams.set('maxResults', '1');
    url.searchParams.set('q', search);
    url.searchParams.set('relevanceLanguage', 'en');
    url.searchParams.set('safeSearch', 'strict');
    url.searchParams.set('videoEmbeddable', 'true');
    url.searchParams.set('key', config.youtubeKey);

    const data = await fetchJson(url);
    const item = data?.items?.[0];
    const videoId = item?.id?.videoId;
    if (videoId) {
      found = {
        url: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
        title: cleanText(item.snippet?.title, 90),
        source: cleanText(item.snippet?.channelTitle, 60) || 'YouTube',
        thumbnail: item.snippet?.thumbnails?.medium?.url || '',
      };
    }
  }

  // The Data API needs an enabled key and quota. The search page fallback
  // keeps the link exact for local use without depending on that key.
  if (!found && config.fallback !== false) {
    found = await resolveVideoFallback(search);
  }
  if (!found) return null;
  writeCache(key, found);
  return found;
}

async function searchWikipedia(host, search, source) {
  const url = new URL(`https://${host}/w/api.php`);
  url.searchParams.set('action', 'query');
  url.searchParams.set('list', 'search');
  url.searchParams.set('srsearch', search);
  url.searchParams.set('srlimit', '5');
  url.searchParams.set('srnamespace', '0');
  url.searchParams.set('format', 'json');
  url.searchParams.set('utf8', '1');

  const data = await fetchJson(url, {
    headers: {
      accept: 'application/json',
      'user-agent': 'EchoLab/1.0 (local study app)',
    },
  });
  const page = (data?.query?.search || []).find(
    (item) => !/disambiguation/i.test(String(item?.title || '')),
  );
  const title = cleanText(page?.title, 90);
  if (!title) return null;
  return {
    url: `https://${host}/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
    title,
    source,
    thumbnail: '',
  };
}

export async function resolveArticle(query, config = resolveConfig()) {
  const search = cleanText(query, 140);
  if (!search) return null;
  // A single word almost always resolves to a dictionary-like entry. Articles
  // should come from topical, multi-word queries.
  if (search.split(/\s+/).filter(Boolean).length < 2) return null;
  const key = cacheKey('article', search);
  const cached = readCache(key);
  if (cached) return cached;

  // Simple English Wikipedia is learner-friendly; fall back to the full one.
  const simple = await searchWikipedia('simple.wikipedia.org', search, 'Simple Wikipedia');
  const value = simple || (await searchWikipedia('en.wikipedia.org', search, 'Wikipedia'));
  if (!value) return null;
  writeCache(key, value);
  return value;
}

/**
 * Resolves up to VIDEO_SEARCHES_PER_REQUEST videos (YouTube quota) and all
 * articles. Unresolved items keep no URL so the client falls back to search.
 */
export async function resolveSuggestions(items, config = resolveConfig()) {
  let videoBudget = VIDEO_SEARCHES_PER_REQUEST;
  return Promise.all(
    (Array.isArray(items) ? items : []).map(async (item) => {
      if (item.kind === 'video') {
        if (videoBudget <= 0) return { ...item, resolved: false };
        videoBudget -= 1;
        const found = await resolveVideo(item.query || item.title, config);
        return found
          ? {
              ...item,
              url: found.url,
              title: found.title || item.title,
              source: found.source,
              thumbnail: found.thumbnail,
              resolved: true,
            }
          : { ...item, resolved: false };
      }
      const found = await resolveArticle(item.query || item.title, config);
      return found
        ? {
            ...item,
            url: found.url,
            title: found.title || item.title,
            source: found.source,
            thumbnail: found.thumbnail,
            resolved: true,
          }
        : { ...item, resolved: false };
    }),
  );
}
