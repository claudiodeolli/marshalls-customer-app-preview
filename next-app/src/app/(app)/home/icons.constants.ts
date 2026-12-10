import type { HomeIconName } from './icons.interface';

export const HOME_ICON_PATHS: Record<HomeIconName, string> = {
  menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  calendar:
    '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><rect x="7.5" y="13.5" width="1.6" height="1.6" rx="0.4" fill="currentColor" stroke="none"/><rect x="11.2" y="13.5" width="1.6" height="1.6" rx="0.4" fill="currentColor" stroke="none"/><rect x="14.9" y="13.5" width="1.6" height="1.6" rx="0.4" fill="currentColor" stroke="none"/><rect x="7.5" y="17.2" width="1.6" height="1.6" rx="0.4" fill="currentColor" stroke="none"/><rect x="11.2" y="17.2" width="1.6" height="1.6" rx="0.4" fill="currentColor" stroke="none"/>',
  clipboard:
    '<rect x="4" y="4" width="16" height="18" rx="2" ry="2"/><path d="M9 4V2.5h6V4"/><path d="M8 11h1"/><path d="M11 11h5"/><path d="M8 15h1"/><path d="M11 15h5"/>',
  heart:
    '<path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2" ry="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2" ry="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  chevron: '<polyline points="9 18 15 12 9 6"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  arrow: '<line x1="4" y1="12" x2="20" y2="12"/><polyline points="14 6 20 12 14 18"/>',
  document:
    '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
};
