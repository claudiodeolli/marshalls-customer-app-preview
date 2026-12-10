import type { ReactNode } from 'react';

export interface AlertProps {
  variant?: string;
  show?: boolean;
  children: ReactNode;
  className?: string;
}
