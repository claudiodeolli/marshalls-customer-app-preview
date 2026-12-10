import { APP_ENTRY_DESKTOP_PATH, APP_ENTRY_MOBILE_MEDIA_QUERY, APP_ENTRY_MOBILE_PATH } from './appEntry.constants';

export function getAppEntryDestination(): string {
  if (typeof window === 'undefined') return APP_ENTRY_DESKTOP_PATH;

  return window.matchMedia(APP_ENTRY_MOBILE_MEDIA_QUERY).matches ? APP_ENTRY_MOBILE_PATH : APP_ENTRY_DESKTOP_PATH;
}
