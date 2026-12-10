import type { ReactElement } from 'react';
import Skeleton from '@/components/ui/Skeleton';
import SkeletonScreen from '@/components/ui/SkeletonScreen';

export default function SkeletonAppointment(): ReactElement {
  return (
    <SkeletonScreen>
      <div
        className="alert alert-primary mb-2"
        style={{ borderRadius: 8, display: 'flex', alignItems: 'center', gap: 10 }}
      >
        <Skeleton width={18} height={18} circle />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
          <Skeleton width="60%" height={14} />
          <Skeleton width="45%" height={14} />
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          padding: '21px',
        }}
      >
        <Skeleton width="45%" height={16} style={{ marginBottom: 28 }} />
        <Skeleton width={260} height={48} radius={50} />
        <Skeleton width={180} height={14} style={{ marginTop: 12 }} />
      </div>
    </SkeletonScreen>
  );
}
