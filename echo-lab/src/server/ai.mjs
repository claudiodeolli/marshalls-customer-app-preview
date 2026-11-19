// Provider adapter for the roleplay coach.
//
// The key lives only here (server side). The browser talks to /api/coach and
// never sees a credential. The provider is chosen with ECHO_AI_PROVIDER so the
// same app can run Gemini, DeepSeek, Qwen, Groq or OpenCode Zen.

import { createHash } from 'node:crypto';

import { normalizeCoachFeedback } from '../shared/roleplay.mjs';
import { normalizeSuggestions, sanitizeProfileInput } from '../shared/profile.mjs';

const TIMEOUT_MS = 15000;
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_LIMIT = 200;

const cache = new Map();

const SYSTEM_PROMPT = [
  'You are a concise English conversation coach for a Brazilian learner.',
  'The learner watched a video and heard the "Video line" below. They replied as if they were taking part in that conversation.',
  'Decide whether the reply makes sense as a response in that context, fix grammar and spelling, and propose a more natural way to say it.',
  'Write "explanation" in Brazilian Portuguese and keep "corrected", "natural" and "suggestions" in English.',
  'Be kind, specific and short: at most 25 words in the explanation. Do not invent context beyond the video line.',
  'If the reply is already good, keep corrected identical to it and still offer one natural alternative.',
  'Set "focus" to the main error areas from: grammar, spelling, vocabulary, word_order, naturalness.',
  'Return only a JSON object with the keys "verdict" (ok, quase or nao), "corrected", "natural", "explanation", "suggestions" (an array of 2 or 3 strings) and "focus" (an array with one or two of those areas).',
].join(' ');

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    verdict: { type: 'STRING', enum: ['ok', 'quase', 'nao'] },
    corrected: { type: 'STRING' },
    natural: { type: 'STRING' },
    explanation: { type: 'STRING' },
    suggestions: { type: 'ARRAY', items: { type: 'STRING' } },
    focus: {
      type: 'ARRAY',
      items: {
        type: 'STRING',
        enum: ['grammar', 'spelling', 'vocabulary', 'word_order', 'naturalness'],
      },
    },
  },
  required: ['verdict', 'corrected', 'natural', 'explanation', 'suggestions', 'focus'],
};

const CONTENT_SYSTEM_PROMPT = [
  'You are a curriculum designer for a Brazilian learner of English.',
  'You receive an aggregated learner profile: difficult words, error focus areas, recent segment scores and roleplay verdicts.',
  'Suggest 4 to 6 pieces of content to practice now: at least 2 videos and 2 articles.',
  'Use only search queries, never URLs. Queries must be specific and in English.',
  'For "video" items, set "query" to a YouTube search phrase and "source" to "YouTube".',
  'For "article" items, suggest readable feature or explainer articles about culture, science, learning or the theme of the video — never dictionary entries, word definitions or one-word topics.',
  'Set an article "query" to a specific multi-word Wikipedia article title (3+ words when possible), for example "Small talk in British culture", "How sleep affects memory" or "The history of coffee". Never use a single vocabulary word as the query.',
  'Write "summary" and every "reason" in Brazilian Portuguese (short); keep "title", "query" and "source" in English.',
  'Do not repeat the same topic twice.',
  'Return only a JSON object with the keys "summary" and "items"; each item has "kind" (video or article), "title", "query", "source" and "reason".',
].join(' ');

const CONTENT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          kind: { type: 'STRING', enum: ['video', 'article'] },
          title: { type: 'STRING' },
          query: { type: 'STRING' },
          source: { type: 'STRING' },
          reason: { type: 'STRING' },
        },
        required: ['kind', 'title', 'query', 'source', 'reason'],
      },
    },
  },
  required: ['summary', 'items'],
};

/**
 * Known providers. `kind` decides the wire format; a provider without a model
 * default (qwen, zen) requires ECHO_AI_MODEL because their catalogs change.
 */
const PROVIDERS = {
  gemini: {
    kind: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model: 'gemini-3.5-flash-lite',
  },
  deepseek: {
    kind: 'openai',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    // Thinking is on by default and reasoning tokens are billed as output.
    extra: { thinking: { type: 'disabled' } },
  },
  groq: {
    kind: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'openai/gpt-oss-120b',
  },
  qwen: {
    kind: 'openai',
    baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    model: '',
  },
  zen: {
    kind: 'openai',
    baseUrl: 'https://opencode.ai/zen/v1',
    model: '',
  },
  openai: {
    kind: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-5-nano',
  },
};

function trimSlash(value) {
  return String(value || '').replace(/\/+$/, '');
}

function parseExtra(value) {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function mergeExtra(...parts) {
  const merged = {};
  for (const part of parts) {
    if (!part) continue;
    Object.assign(merged, part);
  }
  return Object.keys(merged).length ? merged : null;
}

export function aiConfig(env = process.env) {
  const provider = String(env.ECHO_AI_PROVIDER || 'gemini').trim().toLowerCase();
  const preset = PROVIDERS[provider] || { kind: 'openai', baseUrl: '', model: '' };
  const baseUrl = trimSlash(env.ECHO_AI_BASE_URL || preset.baseUrl);
  const model = String(env.ECHO_AI_MODEL || preset.model || '').trim();
  const key = String(env.ECHO_AI_KEY || env.GEMINI_API_KEY || '').trim();
  const extra = mergeExtra(preset.extra, parseExtra(env.ECHO_AI_EXTRA_JSON));
  return {
    provider,
    kind: preset.kind,
    baseUrl,
    model,
    key,
    enabled: Boolean(key && baseUrl && model),
    jsonMode: env.ECHO_AI_JSON_MODE !== 'off',
    extra,
  };
}

export function aiStatus(config = aiConfig()) {
  return {
    enabled: config.enabled,
    provider: config.provider,
    model: config.model,
  };
}

function cacheKey(config, scope, input) {
  return createHash('sha1')
    .update(
      [config.provider, config.model, scope, JSON.stringify(input)].join('\u0000'),
    )
    .digest('hex');
}

function readCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.payload;
}

function writeCache(key, payload) {
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), payload });
}

export function clearCoachCache() {
  cache.clear();
}

function extractJson(text) {
  const value = String(text || '').trim();
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    // Some providers wrap JSON in a code fence despite the instruction.
    const match = value.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

async function callGemini(config, request, signal) {
  const url = `${config.baseUrl}/models/${encodeURIComponent(
    config.model,
  )}:generateContent?key=${encodeURIComponent(config.key)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    signal,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: request.system }] },
      contents: [{ role: 'user', parts: [{ text: request.userText }] }],
      generationConfig: {
        temperature: request.temperature ?? 0.35,
        maxOutputTokens: request.maxTokens ?? 400,
        responseMimeType: 'application/json',
        responseSchema: request.schema,
        // Gemini 3 thinks by default; low effort keeps the correction fast
        // (about 2 s instead of 8 s) and cheaper on output tokens.
        thinkingConfig: { thinkingLevel: 'low' },
      },
    }),
  });
  return response;
}

async function callOpenAi(config, request, signal, { jsonMode = config.jsonMode } = {}) {
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${config.key}`,
    },
    signal,
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: request.system },
        { role: 'user', content: request.userText },
      ],
      temperature: request.temperature ?? 0.35,
      max_tokens: request.maxTokens ?? 400,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      ...(config.extra || {}),
    }),
  });
  return response;
}

function readOpenAiText(data) {
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .join('');
  }
  return '';
}

async function providerError(response) {
  const status = response.status;
  if (status === 400) {
    const text = await response.text().catch(() => '');
    return { code: 'bad-request', text, retryWithoutJson: /response_format/i.test(text) };
  }
  if (status === 401 || status === 403) return { code: 'auth' };
  if (status === 429) return { code: 'rate-limited' };
  return { code: `provider-${status}` };
}

async function requestJson({
  config,
  scope,
  cacheInput,
  system,
  schema,
  userText,
  maxTokens = 400,
  temperature = 0.35,
  normalize,
}) {
  if (!config.enabled) {
    return { ok: false, code: config.key ? 'config' : 'no-key' };
  }
  const key = cacheKey(config, scope, cacheInput);
  const cached = readCache(key);
  if (cached) return { ...cached, cached: true };

  const request = { system, schema, userText, maxTokens, temperature };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response;
  try {
    response =
      config.kind === 'gemini'
        ? await callGemini(config, request, controller.signal)
        : await callOpenAi(config, request, controller.signal);
  } catch (error) {
    clearTimeout(timer);
    return { ok: false, code: error?.name === 'AbortError' ? 'timeout' : 'network' };
  }

  if (!response.ok) {
    const failure = await providerError(response);
    // Some OpenAI-compatible providers reject response_format; retry once
    // without it instead of failing the whole request.
    if (failure.retryWithoutJson) {
      try {
        response = await callOpenAi(config, request, controller.signal, {
          jsonMode: false,
        });
      } catch (error) {
        clearTimeout(timer);
        return { ok: false, code: error?.name === 'AbortError' ? 'timeout' : 'network' };
      }
      if (!response.ok) {
        clearTimeout(timer);
        const retryFailure = await providerError(response);
        return { ok: false, code: retryFailure.code };
      }
    } else if (/^provider-5\d\d$/.test(failure.code)) {
      // 5xx (especially 503 from the free tier) is usually transient; retry
      // once before falling back to the local correction.
      await new Promise((resolve) => setTimeout(resolve, 350));
      try {
        response =
          config.kind === 'gemini'
            ? await callGemini(config, request, controller.signal)
            : await callOpenAi(config, request, controller.signal);
      } catch (error) {
        clearTimeout(timer);
        return { ok: false, code: error?.name === 'AbortError' ? 'timeout' : 'network' };
      }
      if (!response.ok) {
        clearTimeout(timer);
        const retryFailure = await providerError(response);
        return { ok: false, code: retryFailure.code };
      }
    } else {
      clearTimeout(timer);
      return { ok: false, code: failure.code };
    }
  }

  let data;
  try {
    data = await response.json();
  } catch {
    clearTimeout(timer);
    return { ok: false, code: 'bad-json' };
  }
  clearTimeout(timer);

  const text =
    config.kind === 'gemini'
      ? (data?.candidates?.[0]?.content?.parts || [])
          .map((part) => part?.text || '')
          .join('')
          .trim()
      : readOpenAiText(data).trim();
  if (!text) return { ok: false, code: 'empty' };
  const parsed = extractJson(text);
  if (!parsed) return { ok: false, code: 'bad-json' };
  const value = normalize(parsed);
  if (!value) return { ok: false, code: 'bad-shape' };

  const payload = { ok: true, ...value, model: config.model };
  writeCache(key, payload);
  return payload;
}

/**
 * @returns {Promise<{ok: true, feedback: object, model: string} | {ok: false, code: string}>}
 */
export async function coachRoleplay(input, config = aiConfig()) {
  return requestJson({
    config,
    scope: 'coach',
    cacheInput: input,
    system: SYSTEM_PROMPT,
    schema: RESPONSE_SCHEMA,
    userText: `Video line: "${input.line}"\nLearner reply: "${input.reply}"`,
    normalize: (parsed) => {
      const feedback = normalizeCoachFeedback(parsed);
      return feedback ? { feedback } : null;
    },
  });
}

/**
 * @returns {Promise<{ok: true, summary: string, items: object[], model: string} | {ok: false, code: string}>}
 */
export async function suggestContent(profile, config = aiConfig()) {
  const summary = sanitizeProfileInput(profile);
  if (!summary) return { ok: false, code: 'invalid-profile' };
  return requestJson({
    config,
    scope: 'content',
    cacheInput: summary,
    system: CONTENT_SYSTEM_PROMPT,
    schema: CONTENT_SCHEMA,
    userText: `Learner profile:\n${JSON.stringify(summary)}`,
    maxTokens: 600,
    normalize: (parsed) => normalizeSuggestions(parsed),
  });
}
