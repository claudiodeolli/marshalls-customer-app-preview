import {
  INITIAL_PREVIEW_STATE_VERSION,
  NAVIGATION_STORAGE_KEYS,
  PREVIEW_STATE_VERSION_STORAGE_KEY,
} from '@/constants/preview-state.constants';

export function resetarEstadoInicialUmaVez(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    const storedVersion = localStorage.getItem(PREVIEW_STATE_VERSION_STORAGE_KEY);

    if (storedVersion === INITIAL_PREVIEW_STATE_VERSION) return false;

    for (const storageKey of NAVIGATION_STORAGE_KEYS) localStorage.removeItem(storageKey);
    localStorage.setItem(PREVIEW_STATE_VERSION_STORAGE_KEY, INITIAL_PREVIEW_STATE_VERSION);

    return true;
  } catch {
    return false;
  }
}
