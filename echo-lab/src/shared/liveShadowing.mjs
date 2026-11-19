// Live shadowing helpers: split the transcript into short rolling lines and
// pick the reference words that should already have been spoken at a given
// delayed video time.

import { findCutTargetMs, referenceForSegment } from './segments.mjs';

/**
 * Build contiguous shadowing lines from `startMs` to `durationMs`.
 * Each line carries the exact reference words for its interval.
 */
export function buildShadowLines(words, startMs = 0, durationMs = 0, intervalMs = 8000, options = {}) {
  const snap = options.snap !== false;
  const maxLines = Math.max(1, Number(options.maxLines) || 600);
  const interval = Math.max(1000, Number(intervalMs) || 8000);
  const total = Math.max(0, Number(durationMs) || 0);
  const lines = [];
  let cursor = Math.max(0, Number(startMs) || 0);
  let guard = 0;

  while (cursor < total - 150 && guard < maxLines) {
    const cut = snap
      ? findCutTargetMs(words, cursor, interval)
      : { targetMs: cursor + interval };
    let end = Math.min(cut.targetMs, total);
    if (!Number.isFinite(end) || end <= cursor + 200) {
      end = Math.min(cursor + interval, total);
    }
    if (!Number.isFinite(end) || end <= cursor + 50) break;
    const reference = referenceForSegment(words, cursor, end);
    if (reference.words.length) {
      lines.push({
        index: lines.length,
        startMs: cursor,
        endMs: end,
        reference,
      });
    }
    cursor = end;
    guard += 1;
  }

  return lines;
}

/** Which line contains `ms`; clamps to the first/last line. */
export function lineIndexAt(lines, ms) {
  if (!Array.isArray(lines) || !lines.length) return -1;
  const target = Math.max(0, Number(ms) || 0);
  if (target < lines[0].startMs) return 0;
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (target >= lines[index].startMs) return index;
  }
  return 0;
}

/**
 * Reference words that should already be spoken by `effectiveMs`, plus a short
 * lookahead so a word that starts just after the cursor still gets feedback.
 */
export function expectedReferenceWords(reference, effectiveMs, lookaheadMs = 280) {
  const words = reference?.words || [];
  const limit = Math.max(0, Number(effectiveMs) || 0) + Math.max(0, Number(lookaheadMs) || 0);
  return words.filter((word) => Number(word.startMs) <= limit);
}
