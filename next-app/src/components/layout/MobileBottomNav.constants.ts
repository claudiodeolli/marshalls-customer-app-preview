import { plantaoItem } from '@/data/menuItems';
import type { MenuIconDefinition } from '@/models/menu.model';
import type { MobileBottomNavigationItem } from './MobileBottomNav.interface';

const PRESENT_ICON: MenuIconDefinition = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '2',
  inner:
    '<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
};

const HEADSET_ICON: MenuIconDefinition = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '2',
  inner:
    '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"/><path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
};

const HOME_ICON: MenuIconDefinition = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '2',
  inner: '<path d="M3 9.5 12 2l9 7.5V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 13 15 13 15 22"/>',
};

const PROFILE_ICON: MenuIconDefinition = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '2',
  inner: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
};

export const MOBILE_NAVIGATION_ITEMS: MobileBottomNavigationItem[] = [
  { label: 'Plantão 24h', href: '/plantao', icon: plantaoItem.icon },
  { label: 'Clube', href: '/meu-clube', icon: PRESENT_ICON },
  { label: 'Início', href: '/home', icon: HOME_ICON, central: true },
  { label: 'Suporte', href: '/canais-de-contato', icon: HEADSET_ICON },
  { label: 'Perfil', href: '/meus-dados', icon: PROFILE_ICON },
];
