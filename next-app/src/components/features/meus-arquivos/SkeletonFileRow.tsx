import type { ReactElement } from 'react';
import Skeleton from '@/components/ui/Skeleton';

export default function SkeletonFileRow(): ReactElement {
  return (
    <div className="card mb-0">
      <div
        className="card-body"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Skeleton width={18} height={18} />
            <Skeleton width="45%" height={16} />
          </div>
          <Skeleton width="60%" height={13} style={{ marginBottom: 2 }} />
          <Skeleton width="50%" height={13} style={{ marginBottom: 2 }} />
          <Skeleton width="55%" height={13} style={{ marginBottom: 2 }} />
          <Skeleton width="30%" height={12} style={{ marginTop: 4 }} />
        </div>
        <Skeleton width={20} height={20} />
      </div>
    </div>
  );
}
