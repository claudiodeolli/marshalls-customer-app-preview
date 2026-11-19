// Rhythm and fluency feedback for live shadowing. Word arrival times come from
// the recognition stream, so the values are approximate by design; the UI
// presents them as guidance, not as an exam.

/**
 * @param {object} input
 * @param {{startMs:number,endMs:number,words:Array}} input.reference
 * @param {Array} input.ops scoreAttempt ops
 * @param {Array<{atMs:number}>} input.marks recognized word marks
 * @param {number} input.delayMs configured speech delay
 */
export function analyzeRhythm({ reference, ops, marks, delayMs = 0, elapsedMs = null } = {}) {
  const words = reference?.words || [];
  const samples = [];
  const spoken = Array.isArray(marks) ? marks : [];
  for (const op of ops || []) {
    if (!Number.isInteger(op.refIndex) || !Number.isInteger(op.userIndex)) continue;
    if (!['match', 'substitution'].includes(op.type)) continue;
    const ref = words[op.refIndex];
    const mark = spoken[op.userIndex];
    if (!ref || !mark || !Number.isFinite(mark.atMs)) continue;
    samples.push(mark.atMs - (ref.startMs + delayMs));
  }

  const firstMark = spoken.find((mark) => Number.isFinite(mark?.atMs));
  const lastMark = [...spoken].reverse().find((mark) => Number.isFinite(mark?.atMs));
  const firstDelayMs = firstMark ? firstMark.atMs - (Number(reference?.startMs) + delayMs) : null;
  const refStartMs = Number(reference?.startMs);
  const refEndMs = Number(reference?.endMs);
  const lineDurationMs = Math.max(1, refEndMs - refStartMs);
  const progress = elapsedMs === null
    ? 1
    : Math.max(0, Math.min(1, (Number(elapsedMs) - refStartMs) / lineDurationMs));
  const spokenEnd = Math.max(refEndMs, Math.min(refEndMs, Number(elapsedMs) || refEndMs));
  const spanMs = firstMark && lastMark
    ? Math.max(0, Math.min(spokenEnd, Math.max(lastMark.atMs, refEndMs)) - Math.max(refStartMs, firstMark.atMs))
    : 0;
  let wpm = spoken.length >= 2 && spanMs >= 1200 && progress >= 0.7
    ? Math.round((spoken.length / spanMs) * 60000)
    : null;
  if (wpm !== null && (wpm < 40 || wpm > 320)) wpm = null;

  const refDurationMs = Math.max(1, Number(reference?.endMs) - Number(reference?.startMs));
  const refWpm = words.length ? Math.round((words.length / refDurationMs) * 60000) : null;

  let pauses = 0;
  for (let index = 1; index < spoken.length; index += 1) {
    const previous = spoken[index - 1]?.atMs;
    const current = spoken[index]?.atMs;
    if (Number.isFinite(previous) && Number.isFinite(current) && current - previous > 900) {
      pauses += 1;
    }
  }

  const avgDeltaMs = samples.length
    ? Math.round(samples.reduce((sum, value) => sum + value, 0) / samples.length)
    : null;
  const mean = samples.length
    ? samples.reduce((sum, value) => sum + value, 0) / samples.length
    : 0;
  const spreadMs = samples.length
    ? Math.round(
        Math.sqrt(
          samples.reduce((sum, value) => sum + (value - mean) ** 2, 0) / samples.length,
        ),
      )
    : null;
  const early = samples.filter((value) => value < -350).length;
  const late = samples.filter((value) => value > 600).length;
  const onTime = samples.length - early - late;

  let label = 'coletando';
  let tone = 'is-mid';
  if (samples.length >= 3) {
    if (Math.abs(avgDeltaMs) <= 350) {
      label = 'no ritmo';
      tone = 'is-ok';
    } else if (avgDeltaMs < 0) {
      label = 'adiantado';
      tone = 'is-mid';
    } else {
      label = 'atrasado';
      tone = 'is-mid';
    }
    if (Math.abs(avgDeltaMs) > 900 || pauses >= 3) tone = 'is-low';
  }

  return {
    samples: samples.length,
    avgDeltaMs,
    absAvgDeltaMs: avgDeltaMs === null ? null : Math.abs(avgDeltaMs),
    spreadMs,
    early,
    late,
    onTime,
    firstDelayMs: firstDelayMs === null ? null : Math.round(firstDelayMs),
    wpm,
    refWpm,
    pauses,
    label,
    tone,
  };
}

export function rhythmWpmLabel(wpm) {
  if (!Number.isFinite(wpm)) return '—';
  return `${Math.round(wpm)}`;
}
