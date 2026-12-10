'use client';

import { useState, useEffect } from 'react';
import type { ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuth } from '@/lib/AuthContext';
import { mockReferrals } from '@/data/mockData';
import { VITRINE_TRAVADA, CARDS_POR_TAG, limitarPorChave } from '@/lib/vitrine';
import {
  IconPerson,
  IconMedical,
  IconCalendar,
  IconRefresh,
  IconSchedule,
  IconReferral,
} from '@/components/features/encaminhamentos/icons';
import FilterSelect from '@/components/features/encaminhamentos/FilterSelect';
import EmptyState from '@/components/features/encaminhamentos/EmptyState';
import SkeletonCard from '@/components/features/encaminhamentos/SkeletonCard';
import usePrimeiraCarga from '@/hooks/usePrimeiraCarga';
import SkeletonScreen from '@/components/ui/SkeletonScreen';
import { IS_MOCK } from '@/constants/environment.constants';
import type { Referral } from '@/models/referral.model';
import {
  DEFAULT_REFERRAL_STATUS_PRESENTATION,
  INITIAL_REFERRAL_FILTER,
  REFERRAL_FETCH_ERROR_MESSAGE,
  REFERRAL_STATUS_ORDER,
  REFERRAL_STATUS_PRESENTATIONS,
  UNKNOWN_REFERRAL_STATUS_ORDER,
} from './encaminhamentos.constants';
import type { ReferralStatusPresentation } from './encaminhamentos.interface';

function getStatusPresentation(status: string): ReferralStatusPresentation {
  return REFERRAL_STATUS_PRESENTATIONS[status] ?? DEFAULT_REFERRAL_STATUS_PRESENTATION;
}

function formatDate(dateText: string | null | undefined): string {
  if (dateText === null || dateText === undefined || dateText.length === 0) return 'Não informado';

  let parsedDate: Date;
  const textParts = dateText.split(' ');

  if (textParts.length === 2) {
    const [day, month, year] = textParts[0].split('/').map(Number);
    const [hour, minute] = textParts[1].split(':').map(Number);
    parsedDate = new Date(year, month - 1, day, hour, minute);
  } else {
    parsedDate = new Date(dateText);
  }

  if (Number.isNaN(parsedDate.getTime())) return dateText;

  const formattedDate = parsedDate.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const formattedTime = parsedDate.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return `${formattedDate}, às ${formattedTime}`;
}

function parseCreatedAt(createdAt: string | null | undefined): Date {
  if (createdAt === null || createdAt === undefined || createdAt.length === 0) return new Date(0);

  const isoDate = new Date(createdAt);

  if (!Number.isNaN(isoDate.getTime())) return isoDate;

  const textParts = createdAt.split(' ');

  if (textParts.length !== 2) return new Date(0);

  const [day, month, year] = textParts[0].split('/').map(Number);
  const [hour, minute, second] = textParts[1].split(':').map(Number);

  return new Date(year, month - 1, day, hour, minute, second || 0);
}

export default function EncaminhamentosPage(): ReactElement {
  const router = useRouter();
  const { user } = useAuth();

  const [filter, setFilter] = useState(INITIAL_REFERRAL_FILTER);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const primeiraCarga = usePrimeiraCarga();

  useEffect(() => {
    if (user === null) return;

    async function loadReferrals(): Promise<void> {
      setIsPageLoading(true);
      setFetchError(null);

      try {
        if (IS_MOCK) {
          setReferrals(mockReferrals);
          return;
        }

        const response = await api.get('/api/referrals');
        const responseData: unknown = response.data;
        setReferrals(Array.isArray(responseData) ? (responseData as Referral[]) : []);
      } catch (requestError) {
        console.error(requestError);
        setFetchError(REFERRAL_FETCH_ERROR_MESSAGE);
      } finally {
        setIsPageLoading(false);
      }
    }

    loadReferrals();
  }, [user]);

  const visibleReferrals = (filter.length > 0 ? referrals.filter((referral) => referral.status === filter) : referrals)
    .filter((referral) => REFERRAL_STATUS_PRESENTATIONS[referral.status] !== undefined)
    .slice()
    .sort((firstReferral, secondReferral) => {
      const statusOrder =
        (REFERRAL_STATUS_ORDER[firstReferral.status] ?? UNKNOWN_REFERRAL_STATUS_ORDER) -
        (REFERRAL_STATUS_ORDER[secondReferral.status] ?? UNKNOWN_REFERRAL_STATUS_ORDER);

      if (statusOrder !== 0) return statusOrder;

      return parseCreatedAt(firstReferral.createdAt).getTime() - parseCreatedAt(secondReferral.createdAt).getTime();
    });

  const displayedReferrals = VITRINE_TRAVADA
    ? limitarPorChave(visibleReferrals, (referral) => referral.status, CARDS_POR_TAG.encaminhamentos)
    : visibleReferrals;

  return (
    <div>
      <div style={{ marginBottom: '21px' }}>
        <p className="text-muted mb-0" style={{ fontSize: '14px' }}>
          Visualize e acompanhe seus encaminhamentos médicos.
        </p>
      </div>
      <div style={{ marginBottom: '21px' }}>
        <FilterSelect value={filter} onChange={setFilter} />
      </div>

      {fetchError !== null && (
        <div className="alert alert-danger" style={{ borderRadius: '8px' }}>
          {fetchError}
        </div>
      )}

      {isPageLoading || primeiraCarga ? (
        <SkeletonScreen>
          <div className="row">
            {[0].map((skeletonIndex) => (
              <SkeletonCard key={skeletonIndex} />
            ))}
          </div>
        </SkeletonScreen>
      ) : displayedReferrals.length === 0 ? (
        <div className="card">
          <div className="card-body p-0">
            <EmptyState />
          </div>
        </div>
      ) : (
        <div className="row">
          {displayedReferrals.map((referral) => {
            const statusPresentation = getStatusPresentation(referral.status);
            const isScheduled = referral.status === 'SCHEDULED';
            const isPending = referral.status === 'PENDING';

            return (
              <div key={referral.uuid} className="col-12 col-sm-6 col-xl-4 mb-2">
                <div
                  className="card h-100 mb-0"
                  style={{
                    borderRadius: '12px',
                    border: '1px solid rgba(0,0,0,0.07)',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
                    overflow: 'hidden',
                    transition: 'transform 0.3s cubic-bezier(0.4,0,0.2,1), box-shadow 0.3s ease',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                  onMouseEnter={(event) => {
                    event.currentTarget.style.transform = 'translateY(-6px)';
                    event.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.13)';
                  }}
                  onMouseLeave={(event) => {
                    event.currentTarget.style.transform = '';
                    event.currentTarget.style.boxShadow = '0 8px 32px rgba(0,0,0,0.08)';
                  }}
                >
                  <div style={{ height: '4px', background: statusPresentation.gradient, flexShrink: 0 }} />

                  <div className="card-body referral-card-body" style={{ flexGrow: 1 }}>
                    <div className="d-flex align-items-center mb-50" style={{ color: 'var(--primary, #0052ff)' }}>
                      <span style={{ marginRight: '8px', flexShrink: 0 }}>
                        <IconPerson />
                      </span>
                      <span style={{ fontSize: '12px' }}>
                        <strong className="referral-label">Beneficiário:</strong>{' '}
                        <span
                          className="referral-value referral-beneficiary-name"
                          style={{ fontSize: '15px', fontWeight: 700 }}
                        >
                          {referral.beneficiary?.name || 'Não informado'}
                        </span>
                      </span>
                    </div>

                    <div className="d-flex align-items-center mb-50" style={{ color: '#6e6b7b' }}>
                      <span style={{ marginRight: '8px', flexShrink: 0 }}>
                        <IconMedical />
                      </span>
                      <span style={{ fontSize: '12px', color: '#5e5873' }}>
                        <strong className="referral-label">Especialidade:</strong>{' '}
                        <span className="referral-value">{referral.specialty?.name || 'Não informada'}</span>
                      </span>
                    </div>

                    <div className="d-flex align-items-start mb-50" style={{ color: '#6e6b7b' }}>
                      <span style={{ marginRight: '8px', flexShrink: 0, marginTop: '2px' }}>
                        <IconCalendar />
                      </span>
                      <div>
                        <div>
                          <strong className="referral-label">Criado em</strong>
                        </div>
                        <div className="referral-value" style={{ fontSize: '12px' }}>
                          {formatDate(referral.createdAt)}
                        </div>
                      </div>
                    </div>

                    <div className="d-flex align-items-start mb-50" style={{ color: '#6e6b7b' }}>
                      <span style={{ marginRight: '8px', flexShrink: 0, marginTop: '2px' }}>
                        <IconRefresh />
                      </span>
                      <div>
                        <div>
                          <strong className="referral-label">Atualizado em</strong>
                        </div>
                        <div className="referral-value" style={{ fontSize: '12px' }}>
                          {formatDate(referral.updatedAt)}
                        </div>
                      </div>
                    </div>

                    {referral.referredByDoctor?.name !== undefined && referral.referredByDoctor.name.length > 0 && (
                      <div className="d-flex align-items-start mb-50" style={{ color: '#6e6b7b' }}>
                        <span style={{ marginRight: '8px', flexShrink: 0, marginTop: '2px' }}>
                          <IconReferral />
                        </span>
                        <div>
                          <div>
                            <strong className="referral-label">Encaminhado por</strong>
                          </div>
                          <div className="referral-value" style={{ fontSize: '12px' }}>
                            Dr(a). {referral.referredByDoctor.name}
                          </div>
                        </div>
                      </div>
                    )}

                    {statusPresentation.label.length > 0 && (
                      <span
                        className="referral-status-badge"
                        style={{
                          display: 'inline-block',
                          padding: '3px 10px',
                          border: `1px solid ${statusPresentation.color}`,
                          borderRadius: '20px',
                          color: statusPresentation.color,
                          fontSize: '11px',
                          fontWeight: 700,
                          lineHeight: 1.4,
                          background: `${statusPresentation.color}1f`,
                          whiteSpace: 'nowrap',
                          marginTop: '8px',
                        }}
                      >
                        {statusPresentation.label}
                      </span>
                    )}
                  </div>

                  {(isPending || isScheduled) && (
                    <div
                      className="d-flex justify-content-end"
                      style={{ gap: '8px', borderTop: '1px solid #f0f0f0', padding: '12px 16px' }}
                    >
                      {isScheduled && (
                        <button
                          className="btn btn-primary btn-sm btn-agendar-referral"
                          onClick={() => router.push('/agendamentos')}
                          style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                        >
                          <IconSchedule /> Ver agendamento
                        </button>
                      )}
                      {isPending && (
                        <button
                          className="btn btn-primary btn-sm btn-agendar-referral"
                          onClick={() => router.push(`/schedule/calendar?referral=${referral.uuid}`)}
                          style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                        >
                          <IconSchedule /> Agendar
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
