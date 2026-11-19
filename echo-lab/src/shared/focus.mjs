// Shared error categories used by the coach and the learner profile.

export const FOCUS_KEYS = ['grammar', 'spelling', 'vocabulary', 'word_order', 'naturalness'];

export const FOCUS_LABELS = {
  grammar: 'gramática',
  spelling: 'grafia',
  vocabulary: 'vocabulário',
  word_order: 'ordem das palavras',
  naturalness: 'naturalidade',
};

export function normalizeFocusList(value, limit = 3) {
  const list = Array.isArray(value) ? value : [];
  const result = [];
  for (const item of list) {
    const key = String(item ?? '').trim().toLowerCase();
    if (!FOCUS_KEYS.includes(key) || result.includes(key)) continue;
    result.push(key);
    if (result.length >= limit) break;
  }
  return result;
}
