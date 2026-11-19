import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addMiss,
  dueEntries,
  notebookSummary,
  reviewEntry,
} from '../src/shared/notebook.mjs';
import { addPractice, emptyStats, summarizeStats } from '../src/shared/stats.mjs';

const NOW = Date.parse('2026-11-15T12:00:00.000Z');

test('addMiss creates one entry per normalized word', () => {
  let entries = [];
  entries = addMiss(entries, 'Really', 'they have really long trunks', NOW);
  entries = addMiss(entries, 'really', 'another context', NOW + 1000);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].key, 'really');
  assert.equal(entries[0].wrong, 2);
  assert.equal(entries[0].context, 'they have really long trunks');
});

test('reviewEntry schedules and resets with simple intervals', () => {
  const entry = addMiss([], 'elephants', 'in front of the elephants', NOW)[0];
  const knew = reviewEntry(entry, true, NOW);
  assert.equal(knew.level, 1);
  assert.equal(knew.correct, 1);
  assert.ok(Date.parse(knew.dueAt) > NOW);

  const missed = reviewEntry(knew, false, NOW);
  assert.equal(missed.level, 0);
  assert.equal(missed.wrong, 2);
  assert.equal(missed.learned, false);
});

test('notebook summary counts due and learned', () => {
  const entries = [
    { ...addMiss([], 'one', '', NOW)[0], dueAt: new Date(NOW - 1000).toISOString() },
    { ...addMiss([], 'two', '', NOW)[0], dueAt: new Date(NOW + 999999).toISOString() },
    { ...addMiss([], 'three', '', NOW)[0], dueAt: new Date(NOW + 999999).toISOString(), learned: true },
  ];
  assert.equal(dueEntries(entries, NOW).length, 1);
  assert.deepEqual(notebookSummary(entries, NOW), { total: 3, due: 1, learned: 1 });
});

test('stats aggregates days and streak', () => {
  let stats = emptyStats();
  const today = new Date('2026-11-15T12:00:00');
  const yesterday = new Date('2026-11-14T12:00:00');
  stats = addPractice(stats, { date: yesterday, seconds: 120, segments: 2, correct: 10, total: 14 });
  stats = addPractice(stats, { date: today, seconds: 60, segments: 1, correct: 9, total: 10, reviews: 4 });
  const summary = summarizeStats(stats, { days: 7, now: today });
  assert.equal(summary.seconds, 180);
  assert.equal(summary.segments, 3);
  assert.equal(summary.reviews, 4);
  assert.equal(summary.accuracy, 79.2);
  assert.equal(summary.activeDays, 2);
  assert.equal(summary.streak, 2);
  assert.equal(summary.series.length, 7);
});
