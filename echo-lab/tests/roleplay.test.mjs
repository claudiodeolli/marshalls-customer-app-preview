import assert from 'node:assert/strict';
import test from 'node:test';

import {
  MAX_PROMPT_WORDS,
  buildRoleplayPrompt,
  cleanText,
  normalizeCoachFeedback,
  replyLooksConversational,
  roleplayLocalFeedback,
  sanitizeCoachInput,
} from '../src/shared/roleplay.mjs';

function word(display, startMs, endMs) {
  return { display, startMs, endMs };
}

function wordsFrom(text, step = 400) {
  return String(text)
    .split(/\s+/)
    .filter(Boolean)
    .map((token, index) => word(token, index * step, index * step + step - 80));
}

test('buildRoleplayPrompt returns null without usable words', () => {
  assert.equal(buildRoleplayPrompt([], 5000), null);
  assert.equal(buildRoleplayPrompt(null, 5000), null);
  assert.equal(
    buildRoleplayPrompt([word('late', 9000, 9500)], 5000),
    null,
  );
});

test('buildRoleplayPrompt keeps the tail of the speech and its timings', () => {
  const words = wordsFrom(
    'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty',
  );
  const prompt = buildRoleplayPrompt(words, 9000, { maxWords: 6 });
  assert.ok(prompt);
  assert.equal(prompt.words.length, 6);
  assert.equal(prompt.text, 'fifteen sixteen seventeen eighteen nineteen twenty');
  assert.equal(prompt.startMs, words[14].startMs);
  assert.equal(prompt.endMs, words[19].endMs);
});

test('buildRoleplayPrompt starts after a sentence break when possible', () => {
  const words = wordsFrom('We went there. It was raining and the streets were empty today');
  const prompt = buildRoleplayPrompt(words, 5000, { maxWords: 18 });
  assert.ok(prompt);
  assert.equal(prompt.text, 'It was raining and the streets were empty today');
});

test('buildRoleplayPrompt never leaks words spoken after the pause', () => {
  const words = [
    word('Hello', 0, 400),
    word('there', 400, 800),
    word('friend', 800, 1200),
    word('later', 4000, 4400),
  ];
  const prompt = buildRoleplayPrompt(words, 1500);
  assert.ok(prompt);
  assert.equal(prompt.text, 'Hello there friend');
  assert.ok(prompt.endMs <= 1500);
});

test('buildRoleplayPrompt joins punctuation without a space', () => {
  const words = [word('Are', 0, 300), word('you', 300, 600), word('ok', 600, 900), word('?', 900, 1000)];
  const prompt = buildRoleplayPrompt(words, 1200);
  assert.equal(prompt.text, 'Are you ok?');
});

test('cleanText collapses whitespace, strips control chars and caps size', () => {
  assert.equal(cleanText('  a\n\tb  '), 'a b');
  assert.equal(cleanText('a\u0007b'), 'a b');
  assert.equal(cleanText('abcdef', 3), 'abc');
});

test('roleplayLocalFeedback flags empty and echo replies', () => {
  assert.deepEqual(roleplayLocalFeedback('Hello there', ''), { ready: false, reason: 'empty' });
  const echo = roleplayLocalFeedback(
    'We went to the park yesterday',
    'we went to the park yesterday',
  );
  assert.equal(echo.ready, true);
  assert.equal(echo.echo, true);
  assert.equal(echo.overlap, 100);
  const own = roleplayLocalFeedback('We went to the park yesterday', 'I love that place');
  assert.equal(own.echo, false);
  assert.equal(own.words, 4);
});

test('roleplayLocalFeedback marks very short replies', () => {
  const local = roleplayLocalFeedback('How are you?', 'yes');
  assert.equal(local.tooShort, true);
  assert.equal(local.words, 1);
});

test('replyLooksConversational detects pronouns', () => {
  assert.equal(replyLooksConversational('I think it was great'), true);
  assert.equal(replyLooksConversational('very good'), false);
});

test('sanitizeCoachInput validates and caps both fields', () => {
  assert.deepEqual(sanitizeCoachInput({ line: '', reply: 'hi' }), { error: 'invalid-line' });
  assert.deepEqual(sanitizeCoachInput({ line: 'hello', reply: '  ' }), {
    error: 'invalid-reply',
  });
  const long = sanitizeCoachInput({ line: 'a'.repeat(900), reply: 'b'.repeat(900) });
  assert.equal(long.line.length, 600);
  assert.equal(long.reply.length, 600);
});

test('normalizeCoachFeedback caps and drops malformed suggestions', () => {
  const feedback = normalizeCoachFeedback({
    verdict: 'maybe',
    corrected: '  I would love to go. ',
    natural: 'Sounds great to me.',
    explanation: 'x'.repeat(500),
    suggestions: ['one', '  ', null, 'two', 'three', 'four'],
  });
  assert.equal(feedback.verdict, 'quase');
  assert.equal(feedback.corrected, 'I would love to go.');
  assert.equal(feedback.explanation.length, 360);
  assert.deepEqual(feedback.suggestions, ['one', 'two', 'three']);
});

test('normalizeCoachFeedback rejects payloads with no usable text', () => {
  assert.equal(normalizeCoachFeedback(null), null);
  assert.equal(normalizeCoachFeedback({ verdict: 'ok' }), null);
  assert.equal(
    normalizeCoachFeedback({ corrected: '', natural: '', suggestions: [] }),
    null,
  );
});

test('MAX_PROMPT_WORDS is a sane default', () => {
  assert.ok(MAX_PROMPT_WORDS >= 10 && MAX_PROMPT_WORDS <= 24);
});
