import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';

import { clearCoachCache, suggestContent } from '../src/server/ai.mjs';

const GEMINI = {
  provider: 'gemini',
  kind: 'gemini',
  baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  model: 'gemini-test',
  key: 'test-key',
  enabled: true,
  jsonMode: true,
  extra: null,
};

const DEEPSEEK = {
  provider: 'deepseek',
  kind: 'openai',
  baseUrl: 'https://api.deepseek.com',
  model: 'deepseek-flash',
  key: 'deep-key',
  enabled: true,
  jsonMode: true,
  extra: { thinking: { type: 'disabled' } },
};

const PROFILE = {
  words: [{ word: 'elephants', misses: 3 }],
  focus: { grammar: 2 },
  segments: { total: 4, low: 2, lastAccuracy: 55 },
  roleplay: { turns: 2, verdicts: { quase: 1 } },
};

const SUGGESTIONS = {
  summary: 'Foco em escuta e gramática.',
  items: [
    {
      kind: 'video',
      title: 'Elephants in the wild',
      query: 'english lesson elephants listening',
      source: 'YouTube',
      reason: 'Você errou “elephants” 3 vezes.',
    },
    {
      kind: 'article',
      title: 'Present simple practice',
      query: 'present simple english practice',
      source: 'BBC Learning English',
      reason: 'Seu foco recente foi gramática.',
    },
  ],
};

const realFetch = globalThis.fetch;

function stubFetch(handler) {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    const result = await handler(url, options, calls.length);
    return {
      ok: result.status >= 200 && result.status < 300,
      status: result.status,
      json: async () => JSON.parse(result.body),
      text: async () => result.body,
    };
  };
  return calls;
}

function geminiBody(value) {
  return JSON.stringify({
    candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }],
  });
}

function openAiBody(value) {
  return JSON.stringify({
    choices: [{ message: { role: 'assistant', content: JSON.stringify(value) } }],
  });
}

beforeEach(() => {
  clearCoachCache();
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test('suggestContent rejects an invalid profile', async () => {
  assert.deepEqual(await suggestContent(null, GEMINI), {
    ok: false,
    code: 'invalid-profile',
  });
  assert.deepEqual(await suggestContent({}, GEMINI), {
    ok: false,
    code: 'invalid-profile',
  });
});

test('suggestContent reports no-key before calling the provider', async () => {
  const calls = stubFetch(async () => ({ status: 200, body: '{}' }));
  const result = await suggestContent(PROFILE, { ...GEMINI, enabled: false, key: '' });
  assert.deepEqual(result, { ok: false, code: 'no-key' });
  assert.equal(calls.length, 0);
});

test('suggestContent calls Gemini and normalizes the items', async () => {
  let seen = null;
  stubFetch(async (url, options) => {
    seen = { url, options };
    return { status: 200, body: geminiBody(SUGGESTIONS) };
  });
  const result = await suggestContent(PROFILE, GEMINI);
  assert.equal(result.ok, true);
  assert.equal(result.summary, SUGGESTIONS.summary);
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].kind, 'video');
  assert.match(seen.url, /gemini-test:generateContent\?key=test-key/);
  const sent = JSON.parse(seen.options.body);
  assert.match(sent.contents[0].parts[0].text, /elephants/);
  assert.match(sent.contents[0].parts[0].text, /grammar/);
  assert.equal(sent.generationConfig.responseMimeType, 'application/json');
  assert.ok(sent.generationConfig.responseSchema.properties.items);
});

test('suggestContent calls an OpenAI-compatible provider', async () => {
  let seen = null;
  stubFetch(async (url, options) => {
    seen = { url, options };
    return { status: 200, body: openAiBody(SUGGESTIONS) };
  });
  const result = await suggestContent(PROFILE, DEEPSEEK);
  assert.equal(result.ok, true);
  assert.equal(seen.url, 'https://api.deepseek.com/chat/completions');
  const sent = JSON.parse(seen.options.body);
  assert.match(sent.messages[1].content, /elephants/);
  assert.deepEqual(sent.thinking, { type: 'disabled' });
});

test('suggestContent rejects payloads with no items', async () => {
  stubFetch(async () => ({ status: 200, body: openAiBody({ summary: 'x', items: [] }) }));
  const result = await suggestContent(PROFILE, DEEPSEEK);
  assert.equal(result.ok, false);
  assert.equal(result.code, 'bad-shape');
});

test('suggestContent maps provider errors', async () => {
  stubFetch(async () => ({ status: 429, body: '{}' }));
  assert.equal((await suggestContent(PROFILE, GEMINI)).code, 'rate-limited');
  stubFetch(async () => ({ status: 401, body: '{}' }));
  assert.equal((await suggestContent(PROFILE, DEEPSEEK)).code, 'auth');
});

test('suggestContent caches by profile content', async () => {
  let calls = 0;
  stubFetch(async () => {
    calls += 1;
    return { status: 200, body: openAiBody(SUGGESTIONS) };
  });
  const first = await suggestContent(PROFILE, DEEPSEEK);
  const second = await suggestContent(PROFILE, DEEPSEEK);
  const other = await suggestContent(
    { ...PROFILE, words: [{ word: 'trunks', misses: 2 }] },
    DEEPSEEK,
  );
  assert.equal(first.ok, true);
  assert.equal(second.cached, true);
  assert.equal(other.ok, true);
  assert.equal(calls, 2);
});
