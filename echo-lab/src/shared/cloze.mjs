// Cloze hints for dictation: deterministic blanks over the reference line. The
// learner hears the audio and writes the full line; the blanks only reduce the
// cognitive load of the first listening passes.

const DEFAULT_EVERY = 3;
const DEFAULT_MIN_LENGTH = 3;

function wordLength(word) {
  return String(word?.display ?? word ?? '').replace(/[^\p{L}\p{N}]/gu, '').length;
}

/**
 * @param {Array} words reference words
 * @param {{every?:number,minLength?:number}} options
 * @returns {{items:Array<{display:string,hidden:boolean,startMs:number,endMs:number}>, hiddenCount:number}}
 */
export function buildCloze(words, { every = DEFAULT_EVERY, minLength = DEFAULT_MIN_LENGTH } = {}) {
  const list = Array.isArray(words) ? words : [];
  const step = Math.max(2, Math.round(Number(every) || DEFAULT_EVERY));
  const min = Math.max(1, Number(minLength) || DEFAULT_MIN_LENGTH);
  const items = list.map((word) => ({
    display: word.display,
    hidden: false,
    startMs: word.startMs,
    endMs: word.endMs,
  }));
  const eligible = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => wordLength(item) >= min);
  if (!eligible.length) {
    return { items, hiddenCount: 0 };
  }
  let hiddenCount = 0;
  eligible.forEach(({ item }, order) => {
    if (order % step !== 0) return;
    item.hidden = true;
    hiddenCount += 1;
  });
  if (!hiddenCount) {
    const longest = eligible.reduce((best, current) =>
      wordLength(current.item) > wordLength(best.item) ? current : best,
    );
    longest.item.hidden = true;
    hiddenCount = 1;
  }
  // Avoid the very last word being the only blank in a two-word line.
  if (hiddenCount === items.length && items.length > 1) {
    items[items.length - 1].hidden = false;
    hiddenCount -= 1;
  }
  return { items, hiddenCount };
}
