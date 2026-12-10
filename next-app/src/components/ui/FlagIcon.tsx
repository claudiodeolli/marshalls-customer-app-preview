'use client';

import Image from 'next/image';
import { assetPath } from '@/lib/assetPath';
import { FLAG_ASPECT_RATIO } from './FlagIcon.constants';
import type { FlagIconProps } from './FlagIcon.interface';

export default function FlagIcon({ codigo, height = 16, style }: FlagIconProps) {
  if (codigo === undefined || codigo === '') return null;

  return (
    <Image
      src={assetPath(`/icons/flags/${codigo.toLowerCase()}.svg`)}
      alt=""
      width={Math.round(height * FLAG_ASPECT_RATIO)}
      height={height}
      style={{ display: 'inline-block', verticalAlign: 'middle', ...style }}
      loading="eager"
    />
  );
}
