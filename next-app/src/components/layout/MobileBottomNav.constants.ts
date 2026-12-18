import { CLUBE_ICON, SUPORTE_ICON, plantaoItem } from '@/data/menuItems';
import type { MenuIconDefinition } from '@/models/menu.model';
import type { MobileBottomNavigationItem } from './MobileBottomNav.interface';

// Suporte and Perfil use a 2.3 stroke to match the visual weight of the
// Plantão cross and the denser Clube gift, as the client asked on 15/12.
// Clube, Suporte and Início come from Lucide (https://lucide.dev), the line
// icon family of the other bottom bar icons: same 24px grid and stroke 2.
// License: next-app/LICENSES/lucide-ISC.txt
const HEADSET_ICON: MenuIconDefinition = { ...SUPORTE_ICON, strokeWidth: '2.3' };

const HOME_ICON: MenuIconDefinition = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '2',
  inner:
    '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
};

const PROFILE_ICON: MenuIconDefinition = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '2.3',
  inner: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
};

export const MOBILE_NAVIGATION_ITEMS: MobileBottomNavigationItem[] = [
  { label: 'Plantão 24h', href: '/plantao', icon: plantaoItem.icon },
  { label: 'Clube', href: '/meu-clube', icon: CLUBE_ICON },
  { label: 'Início', href: '/home', icon: HOME_ICON, central: true },
  { label: 'Suporte', href: '/canais-de-contato', icon: HEADSET_ICON },
  { label: 'Perfil', href: '/meus-dados', icon: PROFILE_ICON },
];
