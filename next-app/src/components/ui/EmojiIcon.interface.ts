import type { CSSProperties } from 'react';
import type { EmojiIconName } from './EmojiIcon.constants';

export interface EmojiIconProps {
  name: EmojiIconName;
  size?: number;
  style?: CSSProperties;
}
