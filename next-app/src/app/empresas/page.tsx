'use client';

import type { ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import Avatar from '@/components/ui/Avatar';
import FeatherIcon from '@/components/ui/FeatherIcon';
import type { DashboardUserCompany } from '@/models/dashboard-user.model';
import { SELECTABLE_COMPANIES } from './empresas.constants';

export default function EmpresasPage(): ReactElement {
  const router = useRouter();

  function formatDate(isoDate: string): string {
    if (isoDate.length === 0) return '—';

    return isoDate.split('-').reverse().join('/');
  }

  function selectCompany(company: DashboardUserCompany): void {
    router.push('/plantao');
  }

  return (
    <div
      className="d-flex align-items-center justify-content-center"
      style={{ minHeight: '100vh', background: '#f8f8f8', padding: '28px' }}
    >
      <div style={{ width: '100%', maxWidth: '480px' }}>
        <div className="text-center mb-2">
          <h3 className="font-weight-bolder">Selecionar empresa</h3>
          <p className="text-muted">Escolha a empresa que deseja acessar</p>
        </div>

        {SELECTABLE_COMPANIES.map((company) => (
          <div
            key={company.id}
            className="card mb-1"
            style={{ cursor: 'pointer', border: '2px solid #0090ff' }}
            onClick={() => selectCompany(company)}
          >
            <div className="card-body d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center">
                <Avatar variant="light-primary" text={company.name.charAt(0)} size={48} rounded className="mr-1" />
                <div>
                  <div className="font-weight-bold">{company.name}</div>
                  <small className="text-muted">Abertura: {formatDate(company.opened_at)}</small>
                </div>
              </div>
              <FeatherIcon icon="CheckCircle" size={20} className="text-primary" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
