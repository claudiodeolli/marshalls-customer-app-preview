import type { ReactElement } from 'react';
import Skeleton from '@/components/ui/Skeleton';
import SkeletonScreen from '@/components/ui/SkeletonScreen';

export default function SkeletonPlanCard(): ReactElement {
  return (
    <SkeletonScreen>
      <div className="card mb-2 _assinaturas-card" style={{ border: '1px solid rgb(232, 232, 232)' }}>
        <div className="card-body">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '16px',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: '220px' }}>
              <Skeleton width={52} height={52} radius={10} />
              <div>
                <Skeleton width="40%" height={16} style={{ marginBottom: 6 }} />
                <Skeleton width="60%" height={12} style={{ marginBottom: 8 }} />
                <Skeleton width="20%" height={16} />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: '8px',
                flexShrink: 0,
              }}
            >
              <Skeleton width="45%" height={12} />
              <Skeleton width="35%" height={14} />
              <Skeleton width={120} height={32} />
            </div>
          </div>

          <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #ebe9f1' }}>
            <Skeleton width={150} height={24} radius={20} />
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
