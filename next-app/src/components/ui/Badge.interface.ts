import type { ReactNode } from 'react';

export interface BadgeProps {
  variant?: string;
  pill?: boolean;
  children: ReactNode;
  className?: string;
}

export interface StatusBadgeDefinition {
  variant: string;
  label: string;
}
