// Local Anki-like scheduling. Cards use a small SM-2 style scheduler with
// learning steps; everything stays in localStorage. This is the core study
// loop (decks, cards, due queue, ratings, undo-friendly state), not a clone of
// Anki's add-on/media/template ecosystem.

import { normalizeToken } from './text.mjs';

const MINUTE = 60000;
const DAY = 86400000;

let counter = 0;

function makeId(prefix) {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export const DEFAULT_DECK_NAME = 'Meu baralho';
export const RATINGS = [0, 1, 2, 3];
export const RATING_LABELS = ['de novo', 'difícil', 'bom', 'fácil'];

export function createDeck(name = DEFAULT_DECK_NAME, now = Date.now()) {
  return {
    id: makeId('deck'),
    name: String(name || DEFAULT_DECK_NAME).trim().slice(0, 60) || DEFAULT_DECK_NAME,
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
  };
}

export function createCard(
  { deckId, word, context = '', front = '', back = '', tags = [] },
  now = Date.now(),
) {
  const clean = String(word ?? '').trim();
  if (!deckId || !clean) return null;
  const stamp = new Date(now).toISOString();
  return {
    id: makeId('card'),
    deckId,
    word: clean,
    key: normalizeToken(clean),
    context: String(context || '').trim().slice(0, 260),
    front: String(front || clean).trim(),
    back: String(back || context || '').trim().slice(0, 500),
    tags: Array.isArray(tags) ? tags.filter(Boolean).slice(0, 12) : [],
    createdAt: stamp,
    updatedAt: stamp,
    dueAt: stamp,
    intervalDays: 0,
    ease: 2.5,
    reps: 0,
    lapses: 0,
    state: 'new',
    step: 0,
    suspended: false,
    lastReviewedAt: null,
  };
}

export function emptyAnki(now = Date.now()) {
  const deck = createDeck(DEFAULT_DECK_NAME, now);
  return {
    version: 1,
    decks: [deck],
    cards: [],
    reviews: [],
    lastDeckId: deck.id,
    migratedNotebook: false,
  };
}

function inDays(days, now) {
  return new Date(now + Math.max(0, days) * DAY).toISOString();
}

function clampEase(value) {
  return Math.min(3.2, Math.max(1.3, Math.round(value * 100) / 100));
}

/**
 * Apply a rating and return a new card object. Ratings: 0 again, 1 hard,
 * 2 good, 3 easy.
 */
export function rateCard(card, rating, now = Date.now()) {
  if (!card || card.suspended) return card;
  const next = { ...card, tags: [...(card.tags || [])] };
  const value = Math.min(3, Math.max(0, Number(rating) || 0));
  next.reps = (card.reps || 0) + 1;
  next.lastReviewedAt = new Date(now).toISOString();
  next.updatedAt = next.lastReviewedAt;

  if (card.state === 'new') {
    if (value === 0) {
      next.state = 'learning';
      next.step = 0;
      next.dueAt = new Date(now + MINUTE).toISOString();
    } else if (value === 1) {
      next.state = 'learning';
      next.step = 1;
      next.dueAt = new Date(now + 6 * MINUTE).toISOString();
    } else if (value === 2) {
      next.state = 'learning';
      next.step = 2;
      next.dueAt = new Date(now + 10 * MINUTE).toISOString();
    } else {
      next.state = 'review';
      next.step = 0;
      next.intervalDays = 4;
      next.ease = 2.6;
      next.dueAt = inDays(4, now);
    }
    return next;
  }

  if (card.state === 'learning' || card.state === 'relearning') {
    if (value === 0) {
      next.state = 'learning';
      next.step = 0;
      next.dueAt = new Date(now + MINUTE).toISOString();
    } else if (value === 1) {
      next.state = 'learning';
      next.step = 1;
      next.dueAt = new Date(now + 6 * MINUTE).toISOString();
    } else if (value === 2) {
      next.state = 'review';
      next.step = 0;
      next.intervalDays = 1;
      next.dueAt = inDays(1, now);
    } else {
      next.state = 'review';
      next.step = 0;
      next.intervalDays = 4;
      next.ease = clampEase((card.ease || 2.5) + 0.15);
      next.dueAt = inDays(4, now);
    }
    return next;
  }

  // Review card.
  if (value === 0) {
    next.state = 'relearning';
    next.step = 0;
    next.lapses = (card.lapses || 0) + 1;
    next.ease = clampEase((card.ease || 2.5) - 0.2);
    next.dueAt = new Date(now + 10 * MINUTE).toISOString();
    return next;
  }
  if (value === 1) {
    next.intervalDays = Math.max(1, Math.round((card.intervalDays || 1) * 1.2));
    next.ease = clampEase((card.ease || 2.5) - 0.15);
  } else if (value === 2) {
    next.intervalDays = Math.max(1, Math.round((card.intervalDays || 1) * (card.ease || 2.5)));
  } else {
    next.intervalDays = Math.max(1, Math.round((card.intervalDays || 1) * (card.ease || 2.5) * 1.3));
    next.ease = clampEase((card.ease || 2.5) + 0.15);
  }
  next.intervalDays = Math.min(3650, next.intervalDays);
  next.state = 'review';
  next.dueAt = inDays(next.intervalDays, now);
  return next;
}

export function dueLabel(dueAt, now = Date.now()) {
  const diff = Date.parse(dueAt) - now;
  if (!Number.isFinite(diff) || diff <= 0) return 'agora';
  const minutes = Math.max(1, Math.round(diff / MINUTE));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.max(1, Math.round(diff / (60 * MINUTE)));
  if (hours < 24) return `${hours} h`;
  const days = Math.max(1, Math.round(diff / DAY));
  return `${days} d`;
}

export function previewIntervals(card, now = Date.now()) {
  return RATINGS.map((rating) => {
    const scheduled = rateCard(card, rating, now);
    return {
      rating,
      label: RATING_LABELS[rating],
      dueAt: scheduled?.dueAt || null,
      interval: scheduled ? dueLabel(scheduled.dueAt, now) : '—',
    };
  });
}

export function isDue(card, now = Date.now()) {
  if (!card || card.suspended) return false;
  const due = Date.parse(card.dueAt || 0);
  return Number.isFinite(due) ? due <= now : true;
}

export function dueCards(cards, deckId = null, now = Date.now()) {
  return (cards || [])
    .filter((card) => (!deckId || card.deckId === deckId) && isDue(card, now))
    .sort((a, b) => Date.parse(a.dueAt || 0) - Date.parse(b.dueAt || 0));
}

export function deckSummary(cards, deckId, now = Date.now()) {
  const list = (cards || []).filter((card) => card.deckId === deckId);
  return {
    total: list.length,
    new: list.filter((card) => card.state === 'new' && !card.suspended).length,
    learning: list.filter(
      (card) => ['learning', 'relearning'].includes(card.state) && !card.suspended,
    ).length,
    review: list.filter((card) => card.state === 'review' && !card.suspended).length,
    suspended: list.filter((card) => card.suspended).length,
    due: list.filter((card) => isDue(card, now)).length,
    mature: list.filter((card) => card.state === 'review' && (card.intervalDays || 0) >= 21).length,
  };
}

export function addWords(anki, deckId, words, now = Date.now()) {
  const base = anki && Array.isArray(anki.cards) ? anki : emptyAnki(now);
  const deck = base.decks.find((item) => item.id === deckId);
  if (!deck) return { anki: base, added: 0 };
  const existing = new Set(
    base.cards.filter((card) => card.deckId === deckId).map((card) => card.key),
  );
  const cards = [...base.cards];
  let added = 0;
  for (const entry of words || []) {
    const word = String(entry?.word ?? entry ?? '').trim();
    if (!word) continue;
    const key = normalizeToken(word);
    if (!key || existing.has(key)) continue;
    const card = createCard(
      {
        deckId,
        word,
        context: entry?.context || '',
        back: entry?.context || '',
        tags: entry?.tags || [],
      },
      now,
    );
    if (!card) continue;
    existing.add(key);
    cards.push(card);
    added += 1;
  }
  return { anki: { ...base, cards }, added };
}

export function searchCards(cards, { query = '', deckId = null } = {}) {
  const needle = String(query || '').trim().toLowerCase();
  return (cards || []).filter((card) => {
    if (deckId && card.deckId !== deckId) return false;
    if (!needle) return true;
    return [card.word, card.context, card.back, ...(card.tags || [])]
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });
}

export function logReview(anki, cardId, rating, now = Date.now()) {
  if (!anki) return anki;
  const reviews = [
    ...(anki.reviews || []),
    { at: new Date(now).toISOString(), cardId, rating },
  ].slice(-3000);
  return { ...anki, reviews };
}

export function reviewStats(anki, { days = 30, now = Date.now() } = {}) {
  const since = now - days * DAY;
  const reviews = (anki?.reviews || []).filter((review) => Date.parse(review.at) >= since);
  const total = reviews.length;
  const again = reviews.filter((review) => review.rating === 0).length;
  return {
    total,
    again,
    retention: total ? Math.round(((total - again) / total) * 1000) / 10 : null,
  };
}

export function migrateNotebook(anki, notebook, now = Date.now()) {
  const base = anki && Array.isArray(anki.cards) ? anki : emptyAnki(now);
  if (base.migratedNotebook || !Array.isArray(notebook) || !notebook.length) return base;
  const deck = base.decks[0] || createDeck(DEFAULT_DECK_NAME, now);
  base.decks = base.decks.length ? base.decks : [deck];
  const words = notebook
    .filter((entry) => entry?.word)
    .map((entry) => ({ word: entry.word, context: entry.context || '' }));
  const result = addWords({ ...base, migratedNotebook: false }, deck.id, words, now).anki;
  return { ...result, migratedNotebook: true, lastDeckId: base.lastDeckId || deck.id };
}
