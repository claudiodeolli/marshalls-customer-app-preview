import test from 'node:test';
import assert from 'node:assert/strict';

import { buildCloze } from '../src/shared/cloze.mjs';

const words = [
  'All',
  'right,',
  'so',
  'here',
  'we',
  'are',
  'in',
  'front',
  'of',
  'the',
  'elephants',
].map((display, index) => ({
  display,
  startMs: index * 400,
  endMs: index * 400 + 350,
}));

test('buildCloze hides deterministic eligible words', () => {
  const cloze = buildCloze(words, { every: 3, minLength: 3 });
  assert.ok(cloze.hiddenCount > 0);
  const hidden = cloze.items.filter((item) => item.hidden).map((item) => item.display);
  assert.deepEqual(hidden, ['All', 'are', 'elephants']);
  assert.ok(!hidden.includes('so'));
  assert.equal(cloze.items.length, words.length);
});

test('buildCloze keeps timing and handles tiny references', () => {
  const cloze = buildCloze(words, { every: 4 });
  assert.equal(cloze.items[0].startMs, 0);
  assert.equal(cloze.items[0].endMs, 350);
  const empty = buildCloze([]);
  assert.deepEqual(empty.items, []);
  assert.equal(empty.hiddenCount, 0);
  const single = buildCloze([{ display: 'Go', startMs: 0, endMs: 200 }]);
  assert.equal(single.items.length, 1);
});
