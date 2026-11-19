import test from 'node:test';
import assert from 'node:assert/strict';

import { analyzeRhythm } from '../src/shared/rhythm.mjs';

const reference = {
  startMs: 1000,
  endMs: 5000,
  words: [
    { display: 'one', startMs: 1000, endMs: 1400 },
    { display: 'two', startMs: 2200, endMs: 2600 },
    { display: 'three', startMs: 3400, endMs: 3800 },
    { display: 'four', startMs: 4600, endMs: 5000 },
  ],
};

test('analyzeRhythm measures delay against the configured speech delay', () => {
  const ops = [
    { type: 'match', refIndex: 0, userIndex: 0 },
    { type: 'match', refIndex: 1, userIndex: 1 },
    { type: 'substitution', refIndex: 2, userIndex: 2 },
    { type: 'missing', refIndex: 3, userIndex: null },
  ];
  const marks = [
    { atMs: 1700 },
    { atMs: 2900 },
    { atMs: 4100 },
  ];
  const rhythm = analyzeRhythm({ reference, ops, marks, delayMs: 500 });
  assert.equal(rhythm.samples, 3);
  assert.equal(rhythm.avgDeltaMs, 200);
  assert.equal(rhythm.onTime, 3);
  assert.equal(rhythm.early, 0);
  assert.equal(rhythm.late, 0);
  assert.equal(rhythm.label, 'no ritmo');
  assert.equal(rhythm.firstDelayMs, 200);
  assert.ok(rhythm.wpm > 0);
});

test('analyzeRhythm flags lateness and pauses', () => {
  const ops = [
    { type: 'match', refIndex: 0, userIndex: 0 },
    { type: 'match', refIndex: 1, userIndex: 1 },
    { type: 'match', refIndex: 2, userIndex: 2 },
  ];
  const marks = [
    { atMs: 2600 },
    { atMs: 3700 },
    { atMs: 5200 },
  ];
  const rhythm = analyzeRhythm({ reference, ops, marks, delayMs: 0 });
  assert.ok(rhythm.avgDeltaMs > 600);
  assert.equal(rhythm.label, 'atrasado');
  assert.ok(rhythm.pauses >= 1);
});

test('analyzeRhythm is defensive with missing data', () => {
  const empty = analyzeRhythm({});
  assert.equal(empty.samples, 0);
  assert.equal(empty.label, 'coletando');
  assert.equal(empty.wpm, null);
  assert.equal(empty.avgDeltaMs, null);
});
