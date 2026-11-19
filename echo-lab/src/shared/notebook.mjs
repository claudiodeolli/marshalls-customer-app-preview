// Personal word notebook with a small spaced-repetition schedule. Everything
// stays in localStorage; words come from dictation/shadowing mistakes.

import { normalizeToken } from './text.mjs';

export const NOTEBOOK_INTERVALS = [1, 3, 7, 14, 30];

export function noteKey(word) {
  return normalizeToken(String(word ?? '').trim());
}

export function makeEntry(word, context, now = Date.now()) {
  const key = noteKey(word);
  if (!key) return null;
  const stamp = new Date(now).toISOString();
  return {
    key,
    word: String(word ?? '').trim(),
    context: String(context ?? '').trim().slice(0, 220),
    level: 0,
    correct: 0,
    wrong: 1,
    dueAt: stamp,
    createdAt: stamp,
    updatedAt: stamp,
    learned: false,
  };
}

export function addMiss(entries, word, context, now = Date.now()) {
  const key = noteKey(word);
  if (!key || key.length < 2) return entries;
  const list = Array.isArray(entries) ? entries : [];
  const existing = list.find((item) => item.key === key);
  if (existing) {
    existing.wrong += 1;
    existing.updatedAt = new Date(now).toISOString();
    if (context && !existing.context) existing.context = String(context).slice(0, 220);
    return list;
  }
  const entry = makeEntry(word, context, now);
  return entry ? [...list, entry] : list;
}

export function reviewEntry(entry, knew, now = Date.now()) {
  if (!entry) return entry;
  const next = { ...entry };
  next.updatedAt = new Date(now).toISOString();
  if (knew) {
    next.correct += 1;
    next.level = Math.min(NOTEBOOK_INTERVALS.length - 1, (next.level || 0) + 1);
    next.dueAt = new Date(now + NOTEBOOK_INTERVALS[next.level] * 86400000).toISOString();
    next.learned = next.level >= NOTEBOOK_INTERVALS.length - 1;
  } else {
    next.wrong += 1;
    next.level = 0;
    next.dueAt = new Date(now + 600000).toISOString();
    next.learned = false;
  }
  return next;
}

export function dueEntries(entries, now = Date.now()) {
  return (Array.isArray(entries) ? entries : []).filter((entry) => {
    const due = Date.parse(entry.dueAt || 0);
    return Number.isFinite(due) ? due <= now : true;
  });
}

export function notebookSummary(entries, now = Date.now()) {
  const list = Array.isArray(entries) ? entries : [];
  const due = dueEntries(list, now).length;
  const learned = list.filter((entry) => entry.learned).length;
  return { total: list.length, due, learned };
}
