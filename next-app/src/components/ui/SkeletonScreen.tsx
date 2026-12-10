import type { ReactElement } from 'react';
import type { SkeletonScreenProps } from './SkeletonScreen.interface';

export default function SkeletonScreen({ children, label = 'Carregando...' }: SkeletonScreenProps): ReactElement {
  return (
    <div role="status" aria-busy="true" aria-live="polite" data-testid="page-skeleton">
      <span
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: 0,
        }}
      >
        {label}
      </span>
      {children}
    </div>
  );
}
