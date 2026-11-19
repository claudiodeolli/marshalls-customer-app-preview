import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';

import {
  clearResolveCache,
  resolveArticle,
  resolveConfig,
  resolveSuggestions,
  resolveVideo,
} from '../src/server/resolve.mjs';

const realFetch = globalThis.fetch;
let calls = [];

function stubFetch(handler) {
  globalThis.fetch = async (url, options) => {
    const target = String(url);
    calls.push({ url: target, options });
    return handler(target, options, calls.length);
  };
}

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
    text: async () => JSON.stringify(data),
  };
}

function htmlResponse(html, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => html,
  };
}

const CONFIG = { youtubeKey: 'yt-key' };

beforeEach(() => {
  calls = [];
  clearResolveCache();
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test('resolveConfig prefers ECHO_YOUTUBE_KEY and falls back to the AI key', () => {
  assert.equal(resolveConfig({ ECHO_YOUTUBE_KEY: ' yt ' }).youtubeKey, 'yt');
  assert.equal(resolveConfig({ ECHO_AI_KEY: 'ai' }).youtubeKey, 'ai');
  assert.equal(resolveConfig({ GEMINI_API_KEY: 'g' }).youtubeKey, 'g');
  assert.equal(resolveConfig({}).youtubeKey, '');
  assert.equal(resolveConfig({}).fallback, true);
  assert.equal(resolveConfig({ ECHO_YOUTUBE_FALLBACK: 'off' }).fallback, false);
});

test('resolveVideo returns a direct watch URL and caches it', async () => {
  stubFetch(async () =>
    jsonResponse({
      items: [
        {
          id: { videoId: 'abc123' },
          snippet: {
            title: 'Elephants for English learners',
            channelTitle: 'BBC Learning English',
            thumbnails: { medium: { url: 'https://img.test/thumb.jpg' } },
          },
        },
      ],
    }),
  );
  const found = await resolveVideo('english lesson elephants', CONFIG);
  assert.equal(found.url, 'https://www.youtube.com/watch?v=abc123');
  assert.equal(found.title, 'Elephants for English learners');
  assert.equal(found.source, 'BBC Learning English');
  assert.match(calls[0].url, /youtube\/v3\/search/);
  assert.match(calls[0].url, /q=english\+lesson\+elephants/);
  assert.match(calls[0].url, /key=yt-key/);
  const again = await resolveVideo('English Lesson Elephants', CONFIG);
  assert.equal(again.url, found.url);
  assert.equal(calls.length, 1);
});

test('resolveVideo returns null without a key or on 403 when fallback is off', async () => {
  assert.equal(await resolveVideo('anything', { youtubeKey: '', fallback: false }), null);
  assert.equal(calls.length, 0);
  stubFetch(async () => jsonResponse({ error: { code: 403 } }, 403));
  assert.equal(await resolveVideo('anything', { ...CONFIG, fallback: false }), null);
});

test('resolveVideo falls back to the exact video from the YouTube search page', async () => {
  const html = '<html>{"videoRenderer":{"videoId":"xyz987abc12","title":{"runs":[{"text":"Elephants in English"}]},"ownerText":{"runs":[{"text":"BBC Learning English"}]}}}</html>';
  stubFetch(async () => htmlResponse(html));
  const found = await resolveVideo('english lesson elephants', {
    youtubeKey: '',
    fallback: true,
  });
  assert.equal(found.url, 'https://www.youtube.com/watch?v=xyz987abc12');
  assert.equal(found.title, 'Elephants in English');
  assert.equal(found.source, 'BBC Learning English');
  assert.match(calls[0].url, /youtube\.com\/results/);
  assert.match(calls[0].url, /search_query=english\+lesson\+elephants/);
});

test('resolveArticle returns the exact Wikipedia URL and sends a user agent', async () => {
  stubFetch(async () =>
    jsonResponse({ query: { search: [{ title: 'English grammar', pageid: 1 }] } }),
  );
  const found = await resolveArticle('English grammar', {});
  assert.equal(found.url, 'https://simple.wikipedia.org/wiki/English_grammar');
  assert.equal(found.title, 'English grammar');
  assert.equal(found.source, 'Simple Wikipedia');
  assert.match(calls[0].url, /simple\.wikipedia\.org\/w\/api\.php/);
  assert.match(calls[0].options.headers['user-agent'], /EchoLab/);
});

test('resolveArticle falls back to the full Wikipedia', async () => {
  stubFetch(async (url) => {
    if (url.includes('simple.wikipedia')) {
      return jsonResponse({ query: { search: [] } });
    }
    return jsonResponse({ query: { search: [{ title: 'English grammar' }] } });
  });
  const found = await resolveArticle('English grammar', {});
  assert.equal(found.url, 'https://en.wikipedia.org/wiki/English_grammar');
  assert.equal(found.source, 'Wikipedia');
  assert.equal(calls.length, 2);
});

test('resolveArticle returns null when there is no page', async () => {
  stubFetch(async () => jsonResponse({ query: { search: [] } }));
  assert.equal(await resolveArticle('zzzzzzzz topic', {}), null);
  stubFetch(async () => jsonResponse({}, 500));
  assert.equal(await resolveArticle('another topic', {}), null);
});

test('resolveArticle ignores single-word queries so word pages are not recommended', async () => {
  stubFetch(async () => jsonResponse({ query: { search: [{ title: 'Elephant' }] } }));
  assert.equal(await resolveArticle('Elephant', {}), null);
  assert.equal(calls.length, 0);
});

test('resolveSuggestions caps video lookups and flags unresolved items', async () => {
  stubFetch(async (url) => {
    if (url.includes('youtube/v3/search')) {
      const videoId = `v${calls.length}`;
      return jsonResponse({
        items: [
          {
            id: { videoId },
            snippet: { title: `Video ${videoId}`, channelTitle: 'Channel' },
          },
        ],
      });
    }
    return jsonResponse({ query: { search: [{ title: 'English grammar' }] } });
  });
  const items = [
    { kind: 'video', title: 'V1', query: 'one' },
    { kind: 'video', title: 'V2', query: 'two' },
    { kind: 'video', title: 'V3', query: 'three' },
    { kind: 'video', title: 'V4', query: 'four' },
    { kind: 'article', title: 'A1', query: 'English grammar' },
  ];
  const resolved = await resolveSuggestions(items, CONFIG);
  assert.equal(resolved.length, 5);
  assert.equal(resolved.filter((item) => item.kind === 'video' && item.resolved).length, 3);
  assert.equal(resolved[3].resolved, false);
  assert.equal(resolved[3].url, undefined);
  assert.equal(resolved[4].resolved, true);
  assert.match(resolved[4].url, /^https:\/\/(simple|en)\.wikipedia\.org\/wiki\//);
  const videoCalls = calls.filter((call) => call.url.includes('youtube/v3/search'));
  assert.equal(videoCalls.length, 3);
});

test('resolveSuggestions keeps items usable when resolution fails', async () => {
  stubFetch(async () => jsonResponse({ error: true }, 503));
  const resolved = await resolveSuggestions(
    [
      { kind: 'video', title: 'V', query: 'q' },
      { kind: 'article', title: 'A', query: 'q' },
    ],
    CONFIG,
  );
  assert.equal(resolved.every((item) => item.resolved === false), true);
  assert.equal(resolved.every((item) => !item.url), true);
});
