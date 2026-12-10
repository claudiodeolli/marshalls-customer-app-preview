'use client';

import Image from 'next/image';
import type { ReactElement } from 'react';
import { assetPath } from '@/lib/assetPath';
import { TELECONSULTA_ICON_PATHS } from './teleconsultaConstants';
import type { TeleconsultaIconName, TeleconsultaIconProps } from './teleconsulta.interface';

function isTeleconsultaIconName(iconName: string): iconName is TeleconsultaIconName {
  return iconName in TELECONSULTA_ICON_PATHS;
}

export default function TeleconsultaIcon({ name, size, testId }: TeleconsultaIconProps): ReactElement {
  if (!isTeleconsultaIconName(name)) {
    throw new Error(`Unknown teleconsulta icon: ${name}`);
  }

  return (
    <Image
      src={assetPath(TELECONSULTA_ICON_PATHS[name])}
      alt=""
      width={size}
      height={size}
      data-testid={testId}
      loading="eager"
      className="_teleconsulta-icon"
    />
  );
}
