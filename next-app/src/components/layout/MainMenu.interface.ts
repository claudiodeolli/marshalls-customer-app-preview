import type { ComponentType, CSSProperties } from 'react';
import type { MenuIconDefinition } from '@/models/menu.model';

export interface MainMenuProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOverlayClick: () => void;
  mobileOpen: boolean;
}

export interface MainMenuIconProps {
  def: MainMenuIconDefinition;
  hasDot?: boolean;
}

export interface MainMenuIconDefinition extends MenuIconDefinition {
  style?: CSSProperties;
  component?: ComponentType<{ style?: CSSProperties }>;
}

export interface MainMenuTooltipState {
  visible: boolean;
  text: string;
  top: number;
  left: number;
}
