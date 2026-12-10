import { Fragment } from 'react';
import type { ReactElement } from 'react';
import Skeleton from '@/components/ui/Skeleton';
import SkeletonScreen from '@/components/ui/SkeletonScreen';

export default function SkeletonPaymentsTable(): ReactElement {
  return (
    <SkeletonScreen>
      <div className="card _assinaturas-card" style={{ border: '1px solid rgb(232, 232, 232)' }}>
        <div className="table-responsive">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(max-content, 1fr))',
              columnGap: '24px',
              padding: '0 16px',
              minWidth: 'max-content',
              width: '100%',
            }}
          >
            {[0, 1, 2, 3, 4, 5, 6].map((headerIndex) => (
              <div key={`h-${headerIndex}`} style={{ padding: '12px 0', borderBottom: '2px solid #ebe9f1' }}>
                <Skeleton width="70%" height={10} />
              </div>
            ))}
            {[0, 1].map((rowIndex) => (
              <Fragment key={rowIndex}>
                {[0, 1, 2, 3, 4, 5, 6].map((columnIndex) => (
                  <div key={columnIndex} style={{ padding: '12px 0', borderBottom: '1px solid #ebe9f1' }}>
                    <Skeleton width="80%" height={12} />
                  </div>
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
