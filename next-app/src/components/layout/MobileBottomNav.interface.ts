import type { MenuIconDefinition } from '@/models/menu.model';

export interface MobileBottomNavigationItem {
  label: string;
  href: string;
  icon: MenuIconDefinition;
  central?: boolean;
}

export interface MobileBottomNavProps {
  onNavClick?: () => void;
}
