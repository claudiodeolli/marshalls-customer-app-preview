import type { ReactElement } from 'react';
import Skeleton from '@/components/ui/Skeleton';
import SkeletonScreen from '@/components/ui/SkeletonScreen';
import { SLOT_ROW_COUNT } from './SkeletonSlots.constants';

export default function SkeletonSlots(): ReactElement {
  return (
    <SkeletonScreen>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {Array.from({ length: SLOT_ROW_COUNT }).map((_, slotIndex) => (
          <Skeleton key={slotIndex} width={72} height={32} radius={24} />
        ))}
      </div>
    </SkeletonScreen>
  );
}
