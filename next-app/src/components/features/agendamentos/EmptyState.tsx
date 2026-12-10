import type { ReactElement } from 'react';

export default function EmptyState(): ReactElement {
  return (
    <div className="card">
      <div className="card-body" style={{ textAlign: 'center', padding: '35px', color: '#aaa' }}>
        <p className="mb-0" style={{ fontSize: '15px' }}>
          Não há agendamentos no momento.
        </p>
      </div>
    </div>
  );
}
