import type { MouseEventHandler, ReactNode } from 'react';

export type MessageDialogActionVariant = 'primary' | 'danger' | 'outline-secondary';

export interface MessageDialogAction {
  label: string;
  variant: MessageDialogActionVariant;
  onClick: () => void;
  isDisabled?: boolean;
}

export interface MessageDialogProps {
  title?: string;
  titleId?: string;
  testId?: string;
  actions: MessageDialogAction[];
  layer?: number;
  overlayPadding?: number;
  isAnimated?: boolean;
  onOverlayClick?: MouseEventHandler<HTMLDivElement>;
  children: ReactNode;
}
