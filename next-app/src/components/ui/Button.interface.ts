import type { MouseEventHandler, ReactNode } from 'react';

export interface ButtonProps {
  variant?: string;
  size?: string;
  href?: string;
  target?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  block?: boolean;
  children: ReactNode;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}
