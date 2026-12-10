import type { ReactElement } from 'react';
import { HOME_ICON_PATHS } from './icons.constants';
import type { HomeIconProps } from './icons.interface';

export default function Icon({ name, size = 24 }: HomeIconProps): ReactElement {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: HOME_ICON_PATHS[name] }}
    />
  );
}
