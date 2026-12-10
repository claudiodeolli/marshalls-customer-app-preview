'use client';

import Image from 'next/image';
import { assetPath } from '@/lib/assetPath';
import { EMOJI_FILE_NAME_BY_ICON_NAME } from './EmojiIcon.constants';
import type { EmojiIconName } from './EmojiIcon.constants';
import type { EmojiIconProps } from './EmojiIcon.interface';

export function iconPath(name: EmojiIconName): string {
  const fileName: string | undefined = EMOJI_FILE_NAME_BY_ICON_NAME[name];

  if (fileName === undefined) throw new Error(`Unknown emoji icon: ${name}`);

  return assetPath(`/icons/fluent-emoji/${fileName}`);
}

export default function EmojiIcon({ name, size = 24, style }: EmojiIconProps) {
  return <Image src={iconPath(name)} alt="" width={size} height={size} style={style} loading="eager" />;
}
