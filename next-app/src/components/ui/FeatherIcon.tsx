import type { ReactElement } from 'react';
import type { FeatherIconProps } from './FeatherIcon.interface';

// Feather icons drawn inline (no icon package to keep updated). Add the SVG
// children of a new icon here, copied from https://feathericons.com, when a
// screen needs one.
const FEATHER_ICON_SHAPES: Record<string, ReactElement> = {
  CheckCircle: (
    <>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </>
  ),
  X: (
    <>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </>
  ),
};

export default function FeatherIcon({ icon, size = 14, className = '', style }: FeatherIconProps): ReactElement | null {
  const iconShape = FEATHER_ICON_SHAPES[icon.replace(/Icon$/, '')];

  if (iconShape === undefined) return null;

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
      className={className}
      style={style}
      aria-hidden="true"
    >
      {iconShape}
    </svg>
  );
}
