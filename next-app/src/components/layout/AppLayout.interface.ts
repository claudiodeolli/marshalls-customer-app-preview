import type { ReactNode } from 'react';

export interface AppLayoutProps {
  children: ReactNode;
}

export interface BreadcrumbIconProps {
  activeHref: string;
  iconType?: string;
}
