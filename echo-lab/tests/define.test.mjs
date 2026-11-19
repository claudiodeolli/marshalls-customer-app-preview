import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';

import {
  clearDefineCache,
  defineConfig,
  fetchDefinition,
  normalizeWordInput,
} from '../src/server/define.mjs';

const realFetch = globalThis.fetch;
let calls = [];

function stubFetch(handler) {
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return handler(String(url), options, calls.length);
  };
}

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

const CONFIG = { baseUrl: 'https://api.dictionaryapi.dev/api/v2/entries/en' };

const ELEPHANT = [
  {
    word: 'elephant',
    phonetic: '/ˈɛləfənt/',
    phonetics: [{ text: '/ˈɛləfənt/' }],
    meanings: [
      {
        partOfSpeech: 'Noun',
        definitions: [
          { definition: 'A large mammal with a trunk and tusks.' },
          { definition: 'A second sense that should not win.' },
        ],
      },
    ],
  },
];

beforeEach(() => {
  calls = [];
  clearDefineCache();
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test('normalizeWordInput keeps letters and trims punctuation', () => {
  assert.equal(normalizeWordInput('  Elephants! '), 'elephants');
  assert.equal(normalizeWordInput('“thought,”'), 'thought');
  assert.equal(normalizeWordInput(''), '');
});

test('defineConfig allows overriding the base URL', () => {
  assert.match(defineConfig({}).baseUrl, /dictionaryapi\.dev/);
  assert.equal(
    defineConfig({ ECHO_DEFINE_URL: 'http://localhost/define' }).baseUrl,
    'http://localhost/define',
  );
});

test('fetchDefinition returns the main English definition', async () => {
  stubFetch(async () => jsonResponse(ELEPHANT));
  const entry = await fetchDefinition('Elephant', CONFIG);
  assert.equal(entry.word, 'elephant');
  assert.equal(entry.definition, 'A large mammal with a trunk and tusks.');
  assert.equal(entry.partOfSpeech, 'noun');
  assert.equal(entry.phonetic, '/ˈɛləfənt/');
  assert.equal(entry.source, 'dictionaryapi.dev');
  assert.match(calls[0].url, /\/api\/v2\/entries\/en\/elephant$/);
});

test('fetchDefinition caches hits', async () => {
  stubFetch(async () => jsonResponse(ELEPHANT));
  await fetchDefinition('elephant', CONFIG);
  await fetchDefinition('elephant', CONFIG);
  assert.equal(calls.length, 1);
});

test('fetchDefinition caches misses so a word is looked up once', async () => {
  stubFetch(async () => jsonResponse({ title: 'No Definitions Found' }, 404));
  assert.equal(await fetchDefinition('zzzzqqq', CONFIG), null);
  assert.equal(await fetchDefinition('zzzzqqq', CONFIG), null);
  assert.equal(calls.length, 1);
});

test('fetchDefinition returns null on network errors and allows a retry', async () => {
  stubFetch(async () => {
    throw new Error('offline');
  });
  assert.equal(await fetchDefinition('elephant', CONFIG), null);
  assert.equal(await fetchDefinition('elephant', CONFIG), null);
  assert.equal(calls.length, 2);
});

test('fetchDefinition ignores entries without a usable definition', async () => {
  stubFetch(async () =>
    jsonResponse([{ word: 'empty', meanings: [{ partOfSpeech: 'Noun', definitions: [] }] }]),
  );
  assert.equal(await fetchDefinition('empty', CONFIG), null);
});

test('fetchDefinition cleans markup and clamps long text', async () => {
  const long = `${'<b>Note</b> '}${'x'.repeat(400)}`;
  stubFetch(async () =>
    jsonResponse([
      {
        word: 'note',
        meanings: [{ partOfSpeech: 'Noun', definitions: [{ definition: long }] }],
      },
    ]),
  );
  const entry = await fetchDefinition('note', CONFIG);
  assert.ok(entry.definition.startsWith('Note x'));
  assert.equal(entry.definition.includes('<'), false);
  assert.ok(entry.definition.length <= 320);
});

test('fetchDefinition skips empty words without a request', async () => {
  stubFetch(async () => jsonResponse(ELEPHANT));
  assert.equal(await fetchDefinition('   ', CONFIG), null);
  assert.equal(calls.length, 0);
});
