import type { ReactElement } from 'react';
import Skeleton from '@/components/ui/Skeleton';
import SkeletonScreen from '@/components/ui/SkeletonScreen';

function FieldGroup(): ReactElement {
  return (
    <div style={{ marginBottom: 14 }}>
      <Skeleton width="30%" height={10} style={{ marginBottom: 6 }} />
      <Skeleton width="100%" height={38} />
    </div>
  );
}

export default function SkeletonProfile(): ReactElement {
  return (
    <SkeletonScreen>
      <div className="card mb-2">
        <div className="card-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'flex-start' }}>
            <div style={{ flex: '1 1 300px', display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
              <Skeleton width={72} height={72} circle />
              <div style={{ flex: 1, minWidth: 200 }}>
                <Skeleton width="60%" height={14} style={{ marginBottom: 10 }} />
                <Skeleton width="40%" height={12} />
              </div>
            </div>
            <div style={{ flexShrink: 0 }}>
              <Skeleton width={160} height={54} radius={8} />
            </div>
          </div>
        </div>
      </div>

      <div className="row">
        <div className="col-md-6 mb-2">
          <div className="card h-100">
            <div className="card-header">
              <Skeleton width="45%" height={18} />
            </div>
            <div className="card-body">
              {[0, 1, 2, 3, 4].map((fieldIndex) => (
                <FieldGroup key={fieldIndex} />
              ))}
            </div>
          </div>
        </div>

        <div className="col-md-6 mb-2">
          <div className="card h-100">
            <div className="card-header">
              <Skeleton width="45%" height={18} />
            </div>
            <div className="card-body">
              {[0, 1, 2, 3, 4, 5, 6].map((fieldIndex) => (
                <FieldGroup key={fieldIndex} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="row mt-1">
        <div className="col-12">
          <div className="card">
            <div className="card-header">
              <Skeleton width="45%" height={18} />
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-md-6">
                  <FieldGroup />
                </div>
                <div className="col-md-6">
                  <FieldGroup />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row mt-1 mb-3">
        <div className="col-12" style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Skeleton width={190} height={40} />
        </div>
      </div>
    </SkeletonScreen>
  );
}
