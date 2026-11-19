import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test, { afterEach } from 'node:test';

import {
  __resetTtsForTests,
  __setTtsEngineForTests,
  synthesizeSpeech,
  ttsCacheKey,
  ttsConfig,
  warmTts,
} from '../src/server/tts.mjs';

const tempDirs = [];

async function tempDir() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'echo-tts-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  __resetTtsForTests();
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

test('ttsConfig disables with ECHO_TTS=off and normalizes the voice', () => {
  assert.equal(ttsConfig({ ECHO_TTS: 'off' }).enabled, false);
  assert.equal(ttsConfig({}).enabled, true);
  assert.equal(ttsConfig({ ECHO_TTS_VOICE: 'am_michael' }).voice, 'am_michael');
  assert.equal(ttsConfig({ ECHO_TTS_VOICE: 'bad voice!' }).voice, 'af_heart');
  assert.equal(ttsConfig({}).dtype, 'q8');
});

test('ttsCacheKey separates voice, speed and text', () => {
  const base = { text: 'hello', voice: 'af_heart', speed: 1 };
  assert.equal(ttsCacheKey(base), ttsCacheKey({ ...base }));
  assert.notEqual(ttsCacheKey(base), ttsCacheKey({ ...base, voice: 'am_michael' }));
  assert.notEqual(ttsCacheKey(base), ttsCacheKey({ ...base, speed: 0.8 }));
  assert.notEqual(ttsCacheKey(base), ttsCacheKey({ ...base, text: 'hello there' }));
});

test('synthesizeSpeech writes a WAV and reuses the disk cache', async () => {
  const cacheDir = await tempDir();
  let calls = 0;
  __setTtsEngineForTests({
    generate: async (text, { voice, speed }) => {
      calls += 1;
      assert.equal(text, 'Hello there');
      assert.equal(voice, 'af_heart');
      assert.equal(speed, 0.9);
      return { toWav: () => new Uint8Array([82, 73, 70, 70, 1, 2, 3]) };
    },
  });

  const first = await synthesizeSpeech('  Hello   there ', {
    cacheDir,
    voice: 'af_heart',
    speed: 0.9,
  });
  assert.equal(first.cached, false);
  assert.equal(calls, 1);
  const bytes = await fs.readFile(first.file);
  assert.deepEqual([...bytes], [82, 73, 70, 70, 1, 2, 3]);

  const second = await synthesizeSpeech('Hello there', {
    cacheDir,
    voice: 'af_heart',
    speed: 0.9,
  });
  assert.equal(second.cached, true);
  assert.equal(calls, 1);
  assert.equal(second.file, first.file);
});

test('synthesizeSpeech returns null for empty text', async () => {
  const cacheDir = await tempDir();
  __setTtsEngineForTests({ generate: async () => ({ toWav: () => new Uint8Array([1]) }) });
  assert.equal(await synthesizeSpeech('   ', { cacheDir }), null);
});

test('synthesizeSpeech falls back to the default voice if a voice fails', async () => {
  const cacheDir = await tempDir();
  const voices = [];
  __setTtsEngineForTests({
    generate: async (text, { voice }) => {
      voices.push(voice);
      if (voice === 'zz_unknown') throw new Error('unknown voice');
      return { toWav: () => new Uint8Array([1, 2]) };
    },
  });
  const result = await synthesizeSpeech('hello', {
    cacheDir,
    voice: 'zz_unknown',
  });
  assert.deepEqual(voices, ['zz_unknown', 'af_heart']);
  assert.ok(result);
});

test('warmTts loads the engine once', async () => {
  let calls = 0;
  __setTtsEngineForTests({
    generate: async () => {
      calls += 1;
      return { toWav: () => new Uint8Array([1]) };
    },
  });
  assert.equal(await warmTts(ttsConfig({})), true);
  assert.equal(await warmTts(ttsConfig({})), true);
  assert.equal(calls, 0);
});

test('on-demand speech jumps ahead of a background prefetch', async () => {
  const cacheDir = await tempDir();
  const order = [];
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  __setTtsEngineForTests({
    generate: async (text) => {
      order.push(text);
      if (text === 'first') await gate;
      return { toWav: () => new Uint8Array([1]) };
    },
  });

  const first = synthesizeSpeech('first', { cacheDir });
  while (!order.length) {
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
  const background = synthesizeSpeech('second', { cacheDir, prefetch: true });
  const urgent = synthesizeSpeech('third', { cacheDir });
  // Let both calls reach the queue while the first generation is still running.
  await new Promise((resolve) => setTimeout(resolve, 20));
  release();
  await Promise.all([first, background, urgent]);
  assert.deepEqual(order, ['first', 'third', 'second']);
});
