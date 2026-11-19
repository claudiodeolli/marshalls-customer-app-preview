import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';

import {
  aiConfig,
  aiStatus,
  clearCoachCache,
  coachRoleplay,
} from '../src/server/ai.mjs';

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

function geminiBody(feedback) {
  return JSON.stringify({
    candidates: [{ content: { parts: [{ text: JSON.stringify(feedback) }] } }],
  });
}

function openAiBody(feedback) {
  return JSON.stringify({
    choices: [{ message: { role: 'assistant', content: JSON.stringify(feedback) } }],
  });
}

const FEEDBACK = {
  verdict: 'quase',
  corrected: 'I think it is a nice place.',
  natural: 'It looks like a lovely place.',
  explanation: 'Boa resposta; ajuste o tempo verbal.',
  suggestions: ['I would love to go.', 'It seems nice.'],
};

beforeEach(() => {
  clearCoachCache();
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test('aiConfig defaults to Gemini without a key', () => {
  const config = aiConfig({});
  assert.equal(config.provider, 'gemini');
  assert.equal(config.kind, 'gemini');
  assert.equal(config.model, 'gemini-3.5-flash-lite');
  assert.equal(config.enabled, false);
  assert.equal(config.jsonMode, true);
  assert.equal(config.extra, null);
});

test('aiConfig has a DeepSeek preset with thinking disabled', () => {
  const config = aiConfig({ ECHO_AI_PROVIDER: 'deepseek', ECHO_AI_KEY: 'dk' });
  assert.equal(config.kind, 'openai');
  assert.equal(config.baseUrl, 'https://api.deepseek.com');
  assert.equal(config.model, 'deepseek-flash');
  assert.deepEqual(config.extra, { thinking: { type: 'disabled' } });
  assert.equal(config.enabled, true);
});

test('qwen and zen presets require an explicit model', () => {
  assert.equal(aiConfig({ ECHO_AI_PROVIDER: 'qwen', ECHO_AI_KEY: 'q' }).enabled, false);
  const qwen = aiConfig({
    ECHO_AI_PROVIDER: 'qwen',
    ECHO_AI_KEY: 'q',
    ECHO_AI_MODEL: 'qwen3.7-flash',
  });
  assert.equal(qwen.enabled, true);
  assert.equal(qwen.baseUrl, 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1');
  const zen = aiConfig({
    ECHO_AI_PROVIDER: 'zen',
    ECHO_AI_KEY: 'z',
    ECHO_AI_MODEL: 'deepseek-v4.1-flash',
  });
  assert.equal(zen.baseUrl, 'https://opencode.ai/zen/v1');
});

test('aiConfig accepts a custom provider, base URL, json mode and extra body', () => {
  const config = aiConfig({
    ECHO_AI_PROVIDER: 'custom',
    ECHO_AI_KEY: 'k',
    ECHO_AI_BASE_URL: 'https://example.test/v1/',
    ECHO_AI_MODEL: 'my-model',
    ECHO_AI_JSON_MODE: 'off',
    ECHO_AI_EXTRA_JSON: '{"reasoning_effort":"low"}',
  });
  assert.equal(config.enabled, true);
  assert.equal(config.baseUrl, 'https://example.test/v1');
  assert.equal(config.jsonMode, false);
  assert.deepEqual(config.extra, { reasoning_effort: 'low' });
});

test('aiConfig ignores an invalid extra JSON', () => {
  const config = aiConfig({
    ECHO_AI_PROVIDER: 'deepseek',
    ECHO_AI_KEY: 'k',
    ECHO_AI_EXTRA_JSON: '{oops',
  });
  assert.deepEqual(config.extra, { thinking: { type: 'disabled' } });
});

test('aiStatus reports provider and model without the key', () => {
  const status = aiStatus(DEEPSEEK);
  assert.deepEqual(status, {
    enabled: true,
    provider: 'deepseek',
    model: 'deepseek-flash',
  });
  assert.equal('key' in status, false);
});

test('coachRoleplay returns no-key without calling the provider', async () => {
  const calls = stubFetch(async () => ({ status: 200, body: '{}' }));
  const result = await coachRoleplay({ line: 'Hi', reply: 'Hello' }, { ...GEMINI, enabled: false, key: '' });
  assert.deepEqual(result, { ok: false, code: 'no-key' });
  assert.equal(calls.length, 0);
});

test('coachRoleplay reports a missing model as a config error', async () => {
  const result = await coachRoleplay(
    { line: 'Hi', reply: 'Hello' },
    { ...GEMINI, enabled: false, key: 'k', model: '' },
  );
  assert.deepEqual(result, { ok: false, code: 'config' });
});

test('coachRoleplay calls Gemini and normalizes the answer', async () => {
  let seen = null;
  stubFetch(async (url, options) => {
    seen = { url, options };
    return { status: 200, body: geminiBody(FEEDBACK) };
  });
  const result = await coachRoleplay({ line: 'Hi there', reply: 'hello' }, GEMINI);
  assert.equal(result.ok, true);
  assert.equal(result.feedback.corrected, FEEDBACK.corrected);
  assert.match(seen.url, /gemini-test:generateContent\?key=test-key/);
  const sent = JSON.parse(seen.options.body);
  assert.match(sent.contents[0].parts[0].text, /Hi there/);
  assert.equal(sent.generationConfig.responseMimeType, 'application/json');
  assert.deepEqual(sent.generationConfig.thinkingConfig, { thinkingLevel: 'low' });
});

test('coachRoleplay calls an OpenAI-compatible provider', async () => {
  let seen = null;
  stubFetch(async (url, options) => {
    seen = { url, options };
    return { status: 200, body: openAiBody(FEEDBACK) };
  });
  const result = await coachRoleplay({ line: 'Hi there', reply: 'hello' }, DEEPSEEK);
  assert.equal(result.ok, true);
  assert.equal(result.feedback.verdict, 'quase');
  assert.equal(seen.url, 'https://api.deepseek.com/chat/completions');
  assert.equal(seen.options.headers.authorization, 'Bearer deep-key');
  const sent = JSON.parse(seen.options.body);
  assert.equal(sent.model, 'deepseek-flash');
  assert.equal(sent.messages[0].role, 'system');
  assert.match(sent.messages[1].content, /Hi there/);
  assert.deepEqual(sent.response_format, { type: 'json_object' });
  assert.deepEqual(sent.thinking, { type: 'disabled' });
});

test('coachRoleplay retries without response_format when the provider rejects it', async () => {
  const calls = stubFetch(async (url, options, index) => {
    if (index === 1) {
      return { status: 400, body: '{"error":"response_format is not supported"}' };
    }
    return { status: 200, body: openAiBody(FEEDBACK) };
  });
  const result = await coachRoleplay({ line: 'Hi', reply: 'hello' }, DEEPSEEK);
  assert.equal(result.ok, true);
  assert.equal(calls.length, 2);
  const second = JSON.parse(calls[1].options.body);
  assert.equal('response_format' in second, false);
});

test('coachRoleplay retries a transient 5xx once', async () => {
  const calls = stubFetch(async (url, options, index) => {
    if (index === 1) return { status: 503, body: '{}' };
    return { status: 200, body: geminiBody(FEEDBACK) };
  });
  const result = await coachRoleplay({ line: 'Hi', reply: 'hello' }, GEMINI);
  assert.equal(result.ok, true);
  assert.equal(calls.length, 2);
});

test('coachRoleplay maps provider errors', async () => {
  stubFetch(async () => ({ status: 429, body: '{}' }));
  assert.equal((await coachRoleplay({ line: 'a b', reply: 'c' }, GEMINI)).code, 'rate-limited');
  stubFetch(async () => ({ status: 403, body: '{}' }));
  assert.equal((await coachRoleplay({ line: 'a b', reply: 'd' }, DEEPSEEK)).code, 'auth');
  stubFetch(async () => ({ status: 500, body: '{}' }));
  assert.equal((await coachRoleplay({ line: 'a b', reply: 'e' }, DEEPSEEK)).code, 'provider-500');
  stubFetch(async () => ({ status: 400, body: '{"error":"bad schema"}' }));
  assert.equal((await coachRoleplay({ line: 'a b', reply: 'f' }, DEEPSEEK)).code, 'bad-request');
});

test('coachRoleplay rejects malformed payloads', async () => {
  stubFetch(async () => ({ status: 200, body: '{"candidates":[]}' }));
  assert.equal((await coachRoleplay({ line: 'a b', reply: 'c' }, GEMINI)).code, 'empty');
  stubFetch(async () => ({
    status: 200,
    body: JSON.stringify({ choices: [{ message: { content: 'not json' } }] }),
  }));
  assert.equal((await coachRoleplay({ line: 'a b', reply: 'd' }, DEEPSEEK)).code, 'bad-json');
  stubFetch(async () => ({
    status: 200,
    body: JSON.stringify({ choices: [{ message: { content: '{"verdict":"ok"}' } }] }),
  }));
  assert.equal((await coachRoleplay({ line: 'a b', reply: 'e' }, DEEPSEEK)).code, 'bad-shape');
});

test('coachRoleplay extracts JSON wrapped in a code fence', async () => {
  stubFetch(async () => ({
    status: 200,
    body: JSON.stringify({
      choices: [{ message: { content: `\`\`\`json\n${JSON.stringify(FEEDBACK)}\n\`\`\`` } }],
    }),
  }));
  const result = await coachRoleplay({ line: 'Hi', reply: 'hello' }, DEEPSEEK);
  assert.equal(result.ok, true);
  assert.equal(result.feedback.corrected, FEEDBACK.corrected);
});

test('coachRoleplay caches per provider and model', async () => {
  const calls = stubFetch(async () => ({ status: 200, body: openAiBody(FEEDBACK) }));
  const first = await coachRoleplay({ line: 'Hi', reply: 'hello' }, DEEPSEEK);
  const second = await coachRoleplay({ line: 'Hi', reply: 'hello' }, DEEPSEEK);
  const other = await coachRoleplay(
    { line: 'Hi', reply: 'hello' },
    { ...DEEPSEEK, model: 'another-model' },
  );
  assert.equal(first.ok, true);
  assert.equal(second.cached, true);
  assert.equal(other.ok, true);
  assert.equal(calls.length, 2);
});

test('coachRoleplay reports a network failure', async () => {
  globalThis.fetch = async () => {
    throw new Error('offline');
  };
  const result = await coachRoleplay({ line: 'Hi', reply: 'hello' }, GEMINI);
  assert.deepEqual(result, { ok: false, code: 'network' });
});
