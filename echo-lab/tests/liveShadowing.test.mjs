import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildShadowLines,
  expectedReferenceWords,
  lineIndexAt,
} from '../src/shared/liveShadowing.mjs';

const words = [
  { display: 'one', startMs: 0, endMs: 400 },
  { display: 'two', startMs: 700, endMs: 1100 },
  { display: 'three', startMs: 1400, endMs: 1800 },
  { display: 'four', startMs: 2100, endMs: 2500 },
  { display: 'five', startMs: 2800, endMs: 3200 },
  { display: 'six', startMs: 3500, endMs: 3900 },
  { display: 'seven', startMs: 4200, endMs: 4600 },
  { display: 'eight', startMs: 4900, endMs: 5300 },
  { display: 'nine', startMs: 5600, endMs: 5900 },
];

test('buildShadowLines creates contiguous lines with non-empty references', () => {
  const lines = buildShadowLines(words, 0, 6000, 2500);
  assert.ok(lines.length > 0);
  assert.equal(lines[0].startMs, 0);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    assert.ok(line.endMs > line.startMs);
    assert.ok(line.reference.words.length > 0);
    assert.ok(line.reference.text.length > 0);
    if (index > 0) assert.equal(line.startMs, lines[index - 1].endMs);
  }
  assert.ok(lines[lines.length - 1].endMs <= 6000);
});

test('buildShadowLines handles a custom start and an empty transcript', () => {
  const lines = buildShadowLines(words, 2000, 6000, 2000);
  assert.equal(lines[0].startMs, 2000);
  assert.deepEqual(buildShadowLines([], 0, 6000, 5000), []);
  assert.deepEqual(buildShadowLines(words, 6000, 6000, 5000), []);
});

test('lineIndexAt clamps before the first line and after the last one', () => {
  const lines = buildShadowLines(words, 0, 6000, 2000);
  assert.equal(lineIndexAt(lines, -100), 0);
  assert.equal(lineIndexAt(lines, 0), 0);
  assert.equal(lineIndexAt(lines, lines[1].startMs), 1);
  assert.equal(lineIndexAt(lines, 999999), lines.length - 1);
  assert.equal(lineIndexAt([], 1000), -1);
});

test('expectedReferenceWords only returns words due by the delayed time', () => {
  const reference = {
    words: [
      { display: 'a', startMs: 0, endMs: 400 },
      { display: 'b', startMs: 1000, endMs: 1400 },
      { display: 'c', startMs: 2000, endMs: 2400 },
      { display: 'd', startMs: 3000, endMs: 3400 },
    ],
  };
  assert.deepEqual(
    expectedReferenceWords(reference, 1500).map((word) => word.display),
    ['a', 'b'],
  );
  assert.deepEqual(
    expectedReferenceWords(reference, 1750, 280).map((word) => word.display),
    ['a', 'b', 'c'],
  );
  assert.deepEqual(
    expectedReferenceWords(reference, 0, 0).map((word) => word.display),
    ['a'],
  );
  assert.deepEqual(expectedReferenceWords(null, 1000), []);
});
