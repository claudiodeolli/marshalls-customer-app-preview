export type HomeIconName =
  | 'menu'
  | 'user'
  | 'copy'
  | 'calendar'
  | 'clipboard'
  | 'heart'
  | 'clock'
  | 'folder'
  | 'card'
  | 'lock'
  | 'chevron'
  | 'check'
  | 'arrow'
  | 'document';

export interface HomeIconProps {
  name: HomeIconName;
  size?: number;
}
