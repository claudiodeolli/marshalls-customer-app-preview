import type { CSSProperties } from 'react';

export interface AvatarProps {
  variant?: string;
  size?: number | string;
  text?: string;
  icon?: string;
  rounded?: boolean | string;
  className?: string;
  style?: CSSProperties;
}
