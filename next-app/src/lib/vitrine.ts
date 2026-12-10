export { CARDS_POR_TAG, VITRINE_TRAVADA } from '@/constants/vitrine.constants';

export function limitarPorChave<Item>(items: Item[], keyOf: (item: Item) => string, limit: number): Item[] {
  const itemCountByKey = new Map<string, number>();

  return items.filter((item) => {
    const key = keyOf(item);
    const seenCount = itemCountByKey.get(key) ?? 0;

    if (seenCount >= limit) return false;

    itemCountByKey.set(key, seenCount + 1);

    return true;
  });
}
