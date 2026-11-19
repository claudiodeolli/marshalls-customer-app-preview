import assert from 'node:assert/strict';
import test from 'node:test';

import {
  contentSearchUrl,
  emptyProfile,
  hasProfileData,
  localSuggestions,
  normalizeProfile,
  normalizeSuggestions,
  profileFocus,
  profileSummary,
  profileWords,
  recordCoachFocus,
  recordRoleplayTurn,
  recordSegmentScore,
  recordWordMiss,
  sanitizeProfileInput,
} from '../src/shared/profile.mjs';

test('emptyProfile has the expected shape', () => {
  const profile = emptyProfile();
  assert.equal(profile.version, 1);
  assert.deepEqual(profile.words, {});
  assert.deepEqual(profile.segments, { total: 0, low: 0, lastAccuracy: null });
  assert.equal(hasProfileData(profile), false);
});

test('recordWordMiss ignores stopwords and short tokens', () => {
  const profile = emptyProfile();
  assert.equal(recordWordMiss(profile, 'the'), false);
  assert.equal(recordWordMiss(profile, 'a'), false);
  assert.equal(recordWordMiss(profile, 'elephants'), true);
  assert.equal(profile.words.elephants.misses, 1);
  assert.equal(recordWordMiss(profile, 'Elephants,'), true);
  assert.equal(profile.words.elephants.misses, 2);
  assert.equal(hasProfileData(profile), true);
});

test('recordWordMiss caps the number of words by misses', () => {
  const profile = emptyProfile();
  for (let index = 0; index < 120; index += 1) {
    recordWordMiss(profile, `word${index}`, index);
  }
  assert.ok(Object.keys(profile.words).length <= 80);
  const summary = profileSummary(profile, { maxWords: 3 });
  assert.equal(summary.words.length, 3);
  assert.ok(summary.words[0].misses >= summary.words[1].misses);
});

test('recordSegmentScore tracks totals, weak segments and last score', () => {
  const profile = emptyProfile();
  recordSegmentScore(profile, { accuracy: 42 });
  recordSegmentScore(profile, { accuracy: 91 });
  recordSegmentScore(profile, { accuracy: 59 });
  assert.equal(profile.segments.total, 3);
  assert.equal(profile.segments.low, 2);
  assert.equal(profile.segments.lastAccuracy, 59);
  assert.equal(recordSegmentScore(profile, { accuracy: 'x' }), false);
});

test('roleplay turns and coach focus accumulate', () => {
  const profile = emptyProfile();
  recordRoleplayTurn(profile, { verdict: null });
  recordRoleplayTurn(profile, { verdict: 'quase' });
  recordCoachFocus(profile, { focus: ['grammar', 'spelling', 'bogus'], verdict: 'quase' });
  recordCoachFocus(profile, { focus: ['grammar'] });
  assert.equal(profile.roleplay.turns, 2);
  assert.equal(profile.roleplay.verdicts.quase, 2);
  assert.equal(profile.focus.grammar, 2);
  assert.equal(profile.focus.spelling, 1);
  assert.equal(profile.focus.bogus, undefined);
  const focus = profileFocus(profile);
  assert.equal(focus[0].key, 'grammar');
  assert.equal(focus[0].label, 'gramática');
});

test('normalizeProfile caps dirty data', () => {
  const profile = normalizeProfile({
    words: {
      x: { word: 'the', misses: 5 },
      a: { word: 'Elephants', misses: 2 },
      b: { word: '', misses: 3 },
    },
    focus: { grammar: 2, bogus: 9, spelling: -1 },
    segments: { total: 1, low: 4, lastAccuracy: 140 },
    roleplay: { turns: 3, verdicts: { ok: 2, nao: 1 } },
    updatedAt: 'x',
  });
  assert.deepEqual(Object.keys(profile.words), ['elephants']);
  assert.equal(profile.words.elephants.misses, 2);
  assert.deepEqual(profile.focus, { grammar: 2 });
  assert.equal(profile.segments.low, 1);
  assert.equal(profile.segments.lastAccuracy, 100);
  assert.equal(profile.roleplay.verdicts.ok, 2);
  assert.equal(profile.roleplay.verdicts.nao, 1);
  assert.equal(profile.updatedAt, 0);
});

test('profileSummary exposes only aggregated data', () => {
  const profile = emptyProfile();
  recordWordMiss(profile, 'elephants');
  recordWordMiss(profile, 'elephants');
  recordCoachFocus(profile, { focus: ['grammar'], verdict: 'nao' });
  const summary = profileSummary(profile, { maxWords: 5 });
  assert.deepEqual(summary.words, [{ word: 'elephants', misses: 2 }]);
  assert.deepEqual(summary.focus, { grammar: 1 });
  assert.equal(summary.roleplay.verdicts.nao, 1);
  assert.equal('context' in summary.words[0], false);
});

test('sanitizeProfileInput validates the AI payload', () => {
  assert.equal(sanitizeProfileInput(null), null);
  const clean = sanitizeProfileInput({
    words: [{ word: 'Elephants', misses: 3 }, { word: 'x', misses: 0 }],
    focus: { grammar: 2, bogus: 5 },
    segments: { total: 2, low: 5, lastAccuracy: 33.4 },
    roleplay: { turns: 2, verdicts: { ok: 1, wrong: 9 } },
  });
  assert.deepEqual(clean.words, [{ word: 'Elephants', misses: 3 }]);
  assert.deepEqual(clean.focus, { grammar: 2 });
  assert.equal(clean.segments.low, 2);
  assert.equal(clean.segments.lastAccuracy, 33);
  assert.deepEqual(clean.roleplay.verdicts, { ok: 1 });
});

test('normalizeSuggestions caps, dedupes and rejects empty payloads', () => {
  assert.equal(normalizeSuggestions(null), null);
  const value = normalizeSuggestions({
    summary: '  Foco em escuta. ',
    items: [
      { kind: 'video', title: 'A', query: 'english a', source: 'YouTube', reason: 'r1' },
      { kind: 'video', title: 'A2', query: 'English A', source: 'YouTube', reason: 'r2' },
      { kind: 'podcast', title: 'B', query: 'english b', source: 'BBC', reason: 'r3' },
      { kind: 'article', title: '', query: 'empty title', reason: '' },
      { kind: 'article', title: 'C', query: '', reason: '' },
    ],
  });
  assert.equal(value.summary, 'Foco em escuta.');
  assert.equal(value.items.length, 2);
  assert.equal(value.items[0].kind, 'video');
  assert.equal(value.items[1].kind, 'article');
});

test('normalizeSuggestions keeps only exact https links', () => {
  const value = normalizeSuggestions({
    summary: 's',
    items: [
      {
        kind: 'video',
        title: 'V',
        query: 'q1',
        source: 'YouTube',
        reason: 'r',
        url: 'https://www.youtube.com/watch?v=abc',
        resolved: true,
      },
      {
        kind: 'article',
        title: 'A',
        query: 'q2',
        source: 'Wikipedia',
        reason: 'r',
        url: 'javascript:alert(1)',
        resolved: true,
      },
    ],
  });
  assert.equal(value.items[0].url, 'https://www.youtube.com/watch?v=abc');
  assert.equal(value.items[0].resolved, true);
  assert.equal(value.items[1].url, '');
  assert.equal(value.items[1].resolved, false);
});

test('contentSearchUrl builds YouTube and article searches', () => {
  const video = contentSearchUrl({ kind: 'video', query: 'english lesson elephants' });
  assert.match(video, /^https:\/\/www\.youtube\.com\/results\?search_query=/);
  assert.match(video, /english%20lesson%20elephants/);
  const article = contentSearchUrl({
    kind: 'article',
    query: 'elephants examples',
    source: 'BBC',
  });
  assert.match(article, /^https:\/\/duckduckgo\.com\/\?q=/);
  assert.match(article, /BBC/);
  assert.equal(contentSearchUrl({ kind: 'video', query: '' }), '');
});

test('localSuggestions uses difficult words and focus', () => {
  const profile = emptyProfile();
  recordWordMiss(profile, 'elephants');
  recordWordMiss(profile, 'elephants');
  recordCoachFocus(profile, { focus: ['grammar'] });
  const local = localSuggestions(profile);
  assert.ok(local);
  assert.ok(local.items.length >= 2);
  assert.ok(local.items.every((item) => item.title && item.query && item.reason));
  assert.ok(local.items.some((item) => item.kind === 'video'));
  assert.ok(local.items.some((item) => item.kind === 'article'));
  assert.equal(localSuggestions(emptyProfile()), null);
});

test('profileWords sorts by misses', () => {
  const profile = emptyProfile();
  recordWordMiss(profile, 'alpha');
  recordWordMiss(profile, 'beta');
  recordWordMiss(profile, 'beta');
  assert.deepEqual(
    profileWords(profile).map((item) => item.word),
    ['beta', 'alpha'],
  );
});
