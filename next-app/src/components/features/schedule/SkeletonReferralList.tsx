import type { ReactElement } from 'react';
import Skeleton from '@/components/ui/Skeleton';
import SkeletonScreen from '@/components/ui/SkeletonScreen';
import { REFERRAL_ROW_COUNT } from './SkeletonReferralList.constants';

export default function SkeletonReferralList(): ReactElement {
  return (
    <SkeletonScreen>
      <div>
        {Array.from({ length: REFERRAL_ROW_COUNT }).map((_, rowIndex) => (
          <div
            key={rowIndex}
            style={{
              padding: '12px 14px',
              border: '1px solid #e0e0e0',
              borderRadius: 8,
              marginBottom: 8,
            }}
          >
            <Skeleton width="55%" height={15} style={{ marginBottom: 4 }} />
            <Skeleton width="35%" height={12} />
          </div>
        ))}
      </div>
    </SkeletonScreen>
  );
}
