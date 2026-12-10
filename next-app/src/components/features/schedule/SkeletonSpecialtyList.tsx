import type { ReactElement } from 'react';
import Skeleton from '@/components/ui/Skeleton';
import SkeletonScreen from '@/components/ui/SkeletonScreen';
import { SPECIALTY_ROW_COUNT } from './SkeletonSpecialtyList.constants';

export default function SkeletonSpecialtyList(): ReactElement {
  return (
    <SkeletonScreen>
      <div style={{ minHeight: '60vh' }}>
        <Skeleton width="100%" height={42} radius={8} style={{ marginBottom: 14 }} />
        <Skeleton width="40%" height={18} style={{ margin: '14px 0' }} />
        <div className="card">
          <div className="card-body p-0">
            {Array.from({ length: SPECIALTY_ROW_COUNT }).map((_, specialtyIndex) => (
              <div
                key={specialtyIndex}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 16px',
                  borderBottom: specialtyIndex === SPECIALTY_ROW_COUNT - 1 ? 'none' : '1px solid #ebe9f1',
                }}
              >
                <Skeleton width="45%" height={16} />
                <Skeleton width={70} height={24} radius={10} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
