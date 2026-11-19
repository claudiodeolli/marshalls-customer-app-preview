// Roleplay helpers shared by the browser, the local server and the tests.
//
// The roleplay loop is intentionally provider-free: the app builds the prompt
// from the words that were just spoken, scores the reply locally and only then
// asks an AI (through the local server) for grammar/naturalness suggestions.

export const MAX_PROMPT_WORDS = 18;
export const MAX_REPLY_CHARS = 600;
export const MAX_LINE_CHARS = 600;

import { normalizeFocusList } from './focus.mjs';

const SENTENCE_END = /[.!?]["')\]]?$/;
const CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

export function cleanText(value, maxChars = MAX_REPLY_CHARS) {
  return String(value ?? '')
    .replace(CONTROL_CHARS, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxChars);
}

function displayWord(word) {
  return String(word?.display ?? word?.text ?? '').trim();
}

function joinWords(words) {
  return words
    .map(displayWord)
    .filter(Boolean)
    .join(' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Picks the line the learner has to answer: the last words spoken before the
 * manual pause, preferring to start right after a sentence break.
 */
export function buildRoleplayPrompt(words, endMs, { maxWords = MAX_PROMPT_WORDS } = {}) {
  const list = (Array.isArray(words) ? words : []).filter((word) => {
    const start = Number(word?.startMs);
    const end = Number(word?.endMs);
    return (
      Number.isFinite(start) &&
      Number.isFinite(end) &&
      end > start &&
      start < endMs - 40 &&
      displayWord(word)
    );
  });
  if (!list.length) return null;

  const limit = Math.max(3, Number(maxWords) || MAX_PROMPT_WORDS);
  let start = Math.max(0, list.length - limit);

  // If a sentence ended inside the window, start after it so the prompt is a
  // readable line instead of a cut in the middle of a thought.
  for (let index = start; index < list.length - 3; index += 1) {
    if (SENTENCE_END.test(displayWord(list[index]))) {
      start = index + 1;
      break;
    }
  }

  // Extend up to three words so the prompt can end on a natural stop.
  let end = list.length - 1;
  for (let index = end + 1; index < Math.min(list.length, end + 4); index += 1) {
    if (SENTENCE_END.test(displayWord(list[index]))) {
      end = index;
      break;
    }
  }

  const chosen = list.slice(start, end + 1);
  if (!chosen.length) return null;
  const first = chosen[0];
  const last = chosen[chosen.length - 1];
  const text = joinWords(chosen);
  if (!text) return null;

  return {
    text,
    words: chosen,
    startMs: Number(first.startMs),
    endMs: Math.min(Number(endMs), Number(last.endMs) || Number(endMs)),
  };
}

const WORD_RE = /[a-z0-9']+/g;

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .match(WORD_RE) || [];
}

/**
 * Deterministic feedback that works with no AI configured: it never judges
 * meaning, but tells length and whether the reply just echoes the video line.
 */
export function roleplayLocalFeedback(promptText, replyText) {
  const reply = cleanText(replyText);
  if (!reply) return { ready: false, reason: 'empty' };
  const replyWords = reply.split(/\s+/).filter(Boolean);
  const promptTokens = new Set(tokenize(promptText));
  const replyTokens = tokenize(reply);
  const shared = replyTokens.filter((token) => promptTokens.has(token)).length;
  const overlap = replyTokens.length ? shared / replyTokens.length : 0;
  return {
    ready: true,
    words: replyWords.length,
    sentences: (reply.match(/[.!?]+/g) || []).length,
    overlap: Math.round(overlap * 100),
    echo: replyTokens.length >= 3 && overlap >= 0.7,
    tooShort: replyWords.length < 3,
  };
}

/** Personal pronouns that make a reply feel like a real answer to the line. */
export function replyLooksConversational(replyText) {
  return /\b(i|i'm|i’m|me|my|we|we're|you|your|it|that|this|they|he|she)\b/i.test(
    String(replyText || ''),
  );
}

export function sanitizeCoachInput(value) {
  const line = cleanText(value?.line, MAX_LINE_CHARS);
  const reply = cleanText(value?.reply, MAX_REPLY_CHARS);
  if (line.length < 2) return { error: 'invalid-line' };
  if (reply.length < 1) return { error: 'invalid-reply' };
  return { line, reply };
}

const VERDICTS = new Set(['ok', 'quase', 'nao']);

function coachText(value, maxChars) {
  return cleanText(value, maxChars);
}

/**
 * Validates and caps whatever the model returned. The UI never trusts the
 * provider payload directly.
 */
export function normalizeCoachFeedback(value) {
  if (!value || typeof value !== 'object') return null;
  const corrected = coachText(value.corrected, 300);
  const natural = coachText(value.natural, 300);
  const explanation = coachText(value.explanation, 360);
  const suggestions = (Array.isArray(value.suggestions) ? value.suggestions : [])
    .map((item) => coachText(item, 220))
    .filter(Boolean)
    .slice(0, 3);
  if (!corrected && !natural && !suggestions.length) return null;
  return {
    verdict: VERDICTS.has(value.verdict) ? value.verdict : 'quase',
    corrected,
    natural,
    explanation,
    suggestions,
    focus: normalizeFocusList(value.focus),
  };
}
