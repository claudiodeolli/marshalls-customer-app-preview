'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';
import type { StarsProps } from './Stars.interface';

export default function Stars({ value, onChange, size = 20 }: StarsProps): ReactElement {
  const [hoveredStar, setHoveredStar] = useState<number>(0);

  return (
    <div style={{ display: 'flex', gap: '4px' }}>
      {[1, 2, 3, 4, 5].map((starNumber) => (
        <svg
          key={starNumber}
          xmlns="http://www.w3.org/2000/svg"
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill={(hoveredStar || value) >= starNumber ? '#f6c90e' : 'none'}
          stroke={(hoveredStar || value) >= starNumber ? '#f6c90e' : '#ccc'}
          strokeWidth="1.5"
          style={{ cursor: onChange ? 'pointer' : 'default', flexShrink: 0 }}
          onClick={() => onChange?.(starNumber)}
          onMouseEnter={() => onChange && setHoveredStar(starNumber)}
          onMouseLeave={() => onChange && setHoveredStar(0)}
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  );
}
