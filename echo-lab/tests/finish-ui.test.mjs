import assert from 'node:assert/strict';
import test from 'node:test';

import { renderFinishPanel } from '../public/js/ui.js';

function makeLines(count) {
  return Array.from({ length: count }, (_, index) => ({
    key: String(index * 1000),
    startMs: index * 1000,
    endMs: index * 1000 + 800,
    text: `Line number ${index + 1}`,
    accuracy: index % 2 === 0 ? 40 : 90,
    answer: 'attempt',
    attempts: 1,
  }));
}

function baseContext(overrides = {}) {
  return {
    sessionSummary: {
      mode: 'Shadowing',
      accuracy: 62,
      segments: 2,
      words: 20,
      correct: 12,
      seconds: 60,
      attempts: 2,
    },
    finishLines: makeLines(2),
    finishFilter: 'review',
    finishLimit: 12,
    mode: 'shadowing',
    finishDeckDone: false,
    pendingWords: [],
    decks: [],
    contributionSeries: [],
    statsStreak: 0,
    ...overrides,
  };
}

test('renderFinishPanel paginates the sentence list', () => {
  const html = renderFinishPanel(
    baseContext({ finishLines: makeLines(30), finishFilter: 'all', finishLimit: 12 }),
  );
  assert.equal((html.match(/class="finish-line"/g) || []).length, 12);
  assert.match(html, /mostrar mais 12/);
  assert.ok(html.indexOf('finish-actions') < html.indexOf('finish-line-list'));
});

test('renderFinishPanel grows the list with finishLimit', () => {
  const html = renderFinishPanel(
    baseContext({ finishLines: makeLines(30), finishFilter: 'all', finishLimit: 24 }),
  );
  assert.equal((html.match(/class="finish-line"/g) || []).length, 24);
  assert.match(html, /mostrar mais 6/);
});

test('renderFinishPanel filters weak lines first and adapts the wording', () => {
  const html = renderFinishPanel(
    baseContext({ finishLines: makeLines(4), mode: 'dictation' }),
  );
  assert.match(html, /Seus trechos|seus trechos/);
  assert.match(html, /Toque em um trecho/);
  assert.match(html, /2 trechos pedem atenção/);
  assert.equal((html.match(/class="finish-line"/g) || []).length, 2);
  assert.match(html, /Line number 1/);
  assert.match(html, /Line number 3/);
});

test('renderFinishPanel keeps the shadowing wording', () => {
  const html = renderFinishPanel(baseContext({ finishLines: makeLines(2) }));
  assert.match(html, /suas frases/);
  assert.match(html, /Toque em uma frase/);
  assert.match(html, /1 frase pede atenção/);
});
