import type { ReactElement } from 'react';
import type { FilterChipProps } from './FilterChip.interface';

function getSafeColor(color: string | undefined): string {
  return color ?? '#82868b';
}

export default function FilterChip({ label, color }: FilterChipProps): ReactElement {
  const safeColor = getSafeColor(color);

  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 10px',
        border: `1px solid ${safeColor}`,
        borderRadius: '20px',
        color: safeColor,
        fontSize: '12px',
        fontWeight: 600,
        lineHeight: 1.4,
        background: `${safeColor}1f`,
      }}
    >
      {label}
    </span>
  );
}
