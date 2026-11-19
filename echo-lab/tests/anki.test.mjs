import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addWords,
  createCard,
  createDeck,
  deckSummary,
  dueCards,
  emptyAnki,
  migrateNotebook,
  previewIntervals,
  rateCard,
  reviewStats,
  searchCards,
} from '../src/shared/anki.mjs';

const NOW = Date.parse('2026-11-15T12:00:00.000Z');

test('new cards become learning and then review', () => {
  const deck = createDeck('Teste', NOW);
  const card = createCard({ deckId: deck.id, word: 'elephants', context: 'the elephants' }, NOW);
  const again = rateCard(card, 0, NOW);
  assert.equal(again.state, 'learning');
  assert.equal(again.dueAt, new Date(NOW + 60000).toISOString());

  const good = rateCard(card, 2, NOW);
  assert.equal(good.state, 'learning');
  assert.equal(good.dueAt, new Date(NOW + 10 * 60000).toISOString());

  const reviewGood = rateCard(good, 2, NOW);
  assert.equal(reviewGood.state, 'review');
  assert.equal(reviewGood.intervalDays, 1);
});

test('review ratings change interval and ease', () => {
  const deck = createDeck('Teste', NOW);
  const card = {
    ...createCard({ deckId: deck.id, word: 'trunks' }, NOW),
    state: 'review',
    intervalDays: 10,
    ease: 2.5,
  };
  const good = rateCard(card, 2, NOW);
  assert.equal(good.intervalDays, 25);
  const hard = rateCard(card, 1, NOW);
  assert.equal(hard.intervalDays, 12);
  assert.ok(hard.ease < 2.5);
  const easy = rateCard(card, 3, NOW);
  assert.equal(easy.intervalDays, 33);
  assert.ok(easy.ease > 2.5);
  const again = rateCard(card, 0, NOW);
  assert.equal(again.state, 'relearning');
  assert.equal(again.lapses, 1);
});

test('preview labels and due summaries are ready for the UI', () => {
  const deck = createDeck('Teste', NOW);
  const card = createCard({ deckId: deck.id, word: 'hello' }, NOW);
  const preview = previewIntervals(card, NOW);
  assert.equal(preview.length, 4);
  assert.equal(preview[0].interval, '1 min');
  assert.equal(preview[2].interval, '10 min');
  assert.ok(preview[3].interval.includes('d'));
  const summary = deckSummary([card], deck.id, NOW);
  assert.equal(summary.total, 1);
  assert.equal(summary.new, 1);
  assert.equal(summary.due, 1);
  assert.equal(dueCards([card], deck.id, NOW).length, 1);
  assert.equal(dueCards([card], deck.id, NOW + 86400000).length, 1);
});

test('addWords deduplicates normalized words per deck', () => {
  const anki = emptyAnki(NOW);
  const deckId = anki.decks[0].id;
  const first = addWords(anki, deckId, [{ word: 'Really', context: 'really long' }], NOW);
  assert.equal(first.added, 1);
  const second = addWords(first.anki, deckId, [{ word: 'really' }, { word: 'trunks' }], NOW);
  assert.equal(second.added, 1);
  assert.equal(second.anki.cards.length, 2);
});

test('notebook migration creates cards once and search/review stats work', () => {
  let anki = emptyAnki(NOW);
  anki = migrateNotebook(anki, [{ word: 'one', context: 'context one' }], NOW);
  assert.equal(anki.cards.length, 1);
  assert.equal(anki.migratedNotebook, true);
  const again = migrateNotebook(anki, [{ word: 'two', context: '' }], NOW);
  assert.equal(again.cards.length, 1);
  assert.equal(searchCards(again.cards, { query: 'context' }).length, 1);
  const stats = reviewStats({ ...again, reviews: [{ at: new Date(NOW).toISOString(), cardId: 'x', rating: 0 }] }, { days: 7, now: NOW });
  assert.equal(stats.total, 1);
  assert.equal(stats.retention, 0);
});
