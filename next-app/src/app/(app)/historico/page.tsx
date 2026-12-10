'use client';

import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import FeatherIcon from '@/components/ui/FeatherIcon';
import api from '@/lib/api';
import { USER } from '@/data/user';
import { mockHistory } from '@/data/mockData';
import { VITRINE_TRAVADA, CARDS_POR_TAG, limitarPorChave } from '@/lib/vitrine';
import { IconEvent, IconChevronDown } from '@/components/features/historico/icons';
import StatusBadge from '@/components/features/historico/StatusBadge';
import StatusSelect from '@/components/features/historico/StatusSelect';
import TypeSelect from '@/components/features/historico/TypeSelect';
import Stars from '@/components/features/historico/Stars';
import EvaluationModal from '@/components/features/historico/EvaluationModal';
import DocumentsAccordion from '@/components/features/historico/DocumentsAccordion';
import HistoryDateField from '@/components/features/historico/HistoryDateField';
import SkeletonCard from '@/components/features/historico/SkeletonCard';
import EmptyState from '@/components/features/historico/EmptyState';
import EmojiIcon from '@/components/ui/EmojiIcon';
import FlagIcon from '@/components/ui/FlagIcon';
import ModalPortal from '@/components/ui/ModalPortal';
import { MODAL_OVERLAY } from '@/components/ui/modalScale';
import usePrimeiraCarga from '@/hooks/usePrimeiraCarga';
import SkeletonScreen from '@/components/ui/SkeletonScreen';
import { documentUrl } from '@/lib/documentUrl';
import type { HistoryEntry } from '@/models/history-entry.model';
import { IS_MOCK } from '@/constants/environment.constants';
import {
  HISTORY_DAYS_IN_INITIAL_PERIOD,
  HISTORY_DEFAULT_STATUS_FILTER,
  HISTORY_DEFAULT_TYPE_FILTER,
  HISTORY_EMERGENCY_TYPE_LABEL,
  HISTORY_FETCH_LOAD_ERROR_MESSAGE,
  HISTORY_FETCH_SEARCH_ERROR_MESSAGE,
  HISTORY_FILTER_STORAGE_KEY,
  HISTORY_MOBILE_FILTER_MAX_WIDTH_IN_PIXELS,
  HISTORY_REFERRAL_MODAL_EMPTY_MESSAGE,
  HISTORY_SCHEDULED_TYPE_LABEL,
  HISTORY_STATUS_DISPLAY_ORDER,
  HISTORY_STATUS_RANK,
  HISTORY_UNKNOWN_DATE_LABEL,
} from './historico.constants';
import type {
  ConvertedAppointmentDateTime,
  HistoryFilters,
  OpenHistoryDateField,
  ReferralDetails,
} from './historico.interface';

function originRank(record: HistoryEntry): number {
  if (record.type === 'emergency') return 0;

  return record.beneficiaryMedicalReferral !== null ? 1 : 2;
}

function compareForDisplay(firstRecord: HistoryEntry, secondRecord: HistoryEntry): number {
  const firstRank = HISTORY_STATUS_RANK[firstRecord.status] ?? HISTORY_STATUS_DISPLAY_ORDER.length;
  const secondRank = HISTORY_STATUS_RANK[secondRecord.status] ?? HISTORY_STATUS_DISPLAY_ORDER.length;

  return firstRank !== secondRank ? firstRank - secondRank : originRank(firstRecord) - originRank(secondRecord);
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysAgoStr(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);

  return date.toISOString().slice(0, 10);
}

function parseRecordDate(dateText: string | null | undefined): Date | null {
  if (dateText === null || dateText === undefined || dateText.length === 0) return null;

  const [datePart] = dateText.split(' ');

  if (datePart === undefined) return null;

  const [day, month, year] = datePart.split('/');

  return new Date(Number(year), Number(month) - 1, Number(day));
}

function typeLabel(type: string): string {
  if (type === 'emergency') return HISTORY_EMERGENCY_TYPE_LABEL;
  if (type === 'scheduled') return HISTORY_SCHEDULED_TYPE_LABEL;

  return type;
}

function getBrowserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

function isSameTimezoneAsBrazil(timezone: string): boolean {
  const comparedTimezone = timezone.length > 0 ? timezone : getBrowserTimezone();

  try {
    const referenceDate = new Date('2024-07-01T12:00:00Z');
    const formatHour = (zone: string): number =>
      parseInt(
        new Intl.DateTimeFormat('en', { timeZone: zone, hour: 'numeric', hour12: false }).format(referenceDate),
        10,
      );

    return formatHour(comparedTimezone) === formatHour('America/Sao_Paulo');
  } catch {
    return true;
  }
}

function convertAppointmentDateTime(
  dateText: string,
  timeText: string,
  timezone: string,
): ConvertedAppointmentDateTime | null {
  try {
    const [day, month, year] = dateText.split('/');
    const [hour, minute] = timeText.split(':');
    const dateTime = new Date(`${year}-${month}-${day}T${hour}:${minute}:00-03:00`);

    if (Number.isNaN(dateTime.getTime())) return null;

    const targetTimezone = timezone.length > 0 ? timezone : getBrowserTimezone();

    return {
      date: dateTime.toLocaleDateString('pt-BR', {
        timeZone: targetTimezone,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
      time: dateTime.toLocaleTimeString('pt-BR', {
        timeZone: targetTimezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    };
  } catch {
    return null;
  }
}

function saveFilter(filters: HistoryFilters): void {
  try {
    localStorage.setItem(HISTORY_FILTER_STORAGE_KEY, JSON.stringify(filters));
  } catch {
    return;
  }
}

function isoToBrazilianDate(isoDate: string): string {
  if (isoDate.length === 0) return '';

  const [year, month, day] = isoDate.split('-');

  return `${day}/${month}/${year}`;
}

function matchesStatusFilter(recordStatus: string, statusFilter: string): boolean {
  if (recordStatus === statusFilter) return true;
  if (statusFilter === 'CANCELLED' && recordStatus === 'CANCELED') return true;

  return statusFilter === 'CANCELED' && recordStatus === 'CANCELLED';
}

function filterMocks(filters: HistoryFilters): HistoryEntry[] {
  return mockHistory.filter((record) => {
    if (filters.typeFilter.length > 0 && filters.typeFilter !== HISTORY_DEFAULT_TYPE_FILTER) {
      if (record.type !== filters.typeFilter) return false;
    }

    if (filters.statusFilter.length === 0) return true;

    return matchesStatusFilter(record.status, filters.statusFilter);
  });
}

function readStoredHistory(filters: HistoryFilters, mockUuids: Set<string>): HistoryEntry[] {
  try {
    const storedHistory = localStorage.getItem('MOCK_HISTORY');

    if (storedHistory === null) return [];

    const parsedHistory: unknown = JSON.parse(storedHistory);

    if (!Array.isArray(parsedHistory)) return [];

    const storedEntries = parsedHistory as HistoryEntry[];

    return storedEntries
      .filter((record) => !mockUuids.has(record.uuid))
      .filter((record) => {
        if (filters.typeFilter.length > 0 && filters.typeFilter !== HISTORY_DEFAULT_TYPE_FILTER) {
          if (record.type !== filters.typeFilter) return false;
        }

        if (filters.statusFilter.length === 0) return true;

        return matchesStatusFilter(record.status, filters.statusFilter);
      });
  } catch {
    return [];
  }
}

function getRecordsOrigin(record: HistoryEntry): string {
  return record.beneficiaryMedicalReferral !== null ? 'encaminhamento' : 'avulsa';
}

async function fetchHistory(filters: HistoryFilters): Promise<HistoryEntry[]> {
  if (IS_MOCK) {
    const mockRecords = filterMocks(filters);

    if (VITRINE_TRAVADA) {
      const displayedScheduledUuids = new Set(
        limitarPorChave(
          mockRecords.filter((record) => record.status === 'SCHEDULED'),
          getRecordsOrigin,
          CARDS_POR_TAG.historicoAgendadas,
        ).map((record) => record.uuid),
      );

      return mockRecords.filter((record) => record.status !== 'SCHEDULED' || displayedScheduledUuids.has(record.uuid));
    }

    const mockUuids = new Set(mockRecords.map((record) => record.uuid));

    return [...mockRecords, ...readStoredHistory(filters, mockUuids)];
  }

  const dateInitial = isoToBrazilianDate(filters.dateInitial);
  const dateFinal = isoToBrazilianDate(filters.dateFinal);
  const queryString = new URLSearchParams();

  if (dateInitial === dateFinal) {
    queryString.append('date', dateInitial);
  } else {
    queryString.append('dateInitial', dateInitial);
    queryString.append('dateFinal', dateFinal);
  }

  if (filters.typeFilter.length > 0 && filters.typeFilter !== HISTORY_DEFAULT_TYPE_FILTER) {
    queryString.append('type', filters.typeFilter);
  }

  if (filters.statusFilter.length > 0) queryString.append('status', filters.statusFilter);

  const beneficiaryUuid = localStorage.getItem('BENEFICIARY_UUID') ?? '';
  queryString.append('beneficiaryUuid', beneficiaryUuid);

  const response = await api.get(`/api/history?${queryString.toString()}`);
  const responseData: unknown = response.data;

  return Array.isArray(responseData) ? (responseData as HistoryEntry[]) : [];
}

function getReferralDoctorName(referredByDoctor: unknown): string | null {
  if (referredByDoctor === null || referredByDoctor === undefined) return null;
  if (typeof referredByDoctor === 'string') return referredByDoctor.length > 0 ? referredByDoctor : null;
  if (typeof referredByDoctor !== 'object') return null;
  if (!('name' in referredByDoctor)) return null;

  return typeof referredByDoctor.name === 'string' ? referredByDoctor.name : null;
}

function getReferralDetails(record: HistoryEntry): ReferralDetails {
  const referral = record.beneficiaryMedicalReferral;

  if (referral === null) {
    return {
      medico: null,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  return {
    medico: getReferralDoctorName(referral.referredByDoctor),
    createdAt: referral.createdAt ?? record.createdAt,
    updatedAt: referral.updatedAt ?? record.updatedAt,
  };
}

function compareNullableDates(firstDate: Date | null, secondDate: Date | null): number {
  if (firstDate === null && secondDate === null) return 0;
  if (firstDate === null) return 1;
  if (secondDate === null) return -1;

  return firstDate.getTime() - secondDate.getTime();
}

function compareRecordsByDate(firstRecord: HistoryEntry, secondRecord: HistoryEntry): number {
  const firstAppointmentDate = parseRecordDate(firstRecord.appointmentBegin);
  const secondAppointmentDate = parseRecordDate(secondRecord.appointmentBegin);

  if (firstAppointmentDate === null && secondAppointmentDate === null) {
    return compareNullableDates(parseRecordDate(firstRecord.createdAt), parseRecordDate(secondRecord.createdAt));
  }

  return compareNullableDates(firstAppointmentDate, secondAppointmentDate);
}

export default function HistoricoPage(): ReactElement {
  const today = todayStr();
  const sevenDaysAgo = daysAgoStr(HISTORY_DAYS_IN_INITIAL_PERIOD);
  const router = useRouter();

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [dateInitial, setDateInitial] = useState(sevenDaysAgo);
  const [dateFinal, setDateFinal] = useState(today);
  const [typeFilter, setTypeFilter] = useState(HISTORY_DEFAULT_TYPE_FILTER);
  const [statusFilter, setStatusFilter] = useState(HISTORY_DEFAULT_STATUS_FILTER);
  const [isLoading, setIsLoading] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [records, setRecords] = useState<HistoryEntry[]>([]);
  const [evaluationTarget, setEvaluationTarget] = useState<HistoryEntry | null>(null);
  const [referralModal, setReferralModal] = useState<ReferralDetails | null>(null);
  const [purchaseModal, setPurchaseModal] = useState<HistoryEntry | null>(null);
  const [timezone, setTimezone] = useState('');
  const [openDateField, setOpenDateField] = useState<OpenHistoryDateField>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const primeiraCarga = usePrimeiraCarga();
  const purchaseDetails = purchaseModal?.purchaseDetails ?? null;
  const paymentMethod = purchaseDetails?.paymentMethod ?? '';
  const purchaseCard = purchaseDetails?.card ?? null;

  useEffect(() => {
    setTimezone(getBrowserTimezone());
  }, []);

  useEffect(() => {
    const initialDateLimit = todayStr();
    const weekAgoDateLimit = daysAgoStr(HISTORY_DAYS_IN_INITIAL_PERIOD);
    const defaultFilters: HistoryFilters = {
      dateInitial: weekAgoDateLimit,
      dateFinal: initialDateLimit,
      typeFilter: HISTORY_DEFAULT_TYPE_FILTER,
      statusFilter: HISTORY_DEFAULT_STATUS_FILTER,
    };

    setDateInitial(defaultFilters.dateInitial);
    setDateFinal(defaultFilters.dateFinal);
    setTypeFilter(defaultFilters.typeFilter);
    setStatusFilter(defaultFilters.statusFilter);

    async function loadInitialHistory(): Promise<void> {
      try {
        const historyRecords = await fetchHistory(defaultFilters);
        setRecords(historyRecords);
      } catch (requestError) {
        console.error(requestError);
        setFetchError(HISTORY_FETCH_LOAD_ERROR_MESSAGE);
      } finally {
        setIsPageLoading(false);
      }
    }

    loadInitialHistory();

    return () => {
      try {
        localStorage.removeItem(HISTORY_FILTER_STORAGE_KEY);
      } catch {
        return;
      }
    };
  }, []);

  async function applyFilter(): Promise<void> {
    const filters: HistoryFilters = { dateInitial, dateFinal, typeFilter, statusFilter };
    saveFilter(filters);
    setIsLoading(true);
    setFetchError(null);

    try {
      const historyRecords = await fetchHistory(filters);
      setRecords(historyRecords);
    } catch (requestError) {
      console.error(requestError);
      setFetchError(HISTORY_FETCH_SEARCH_ERROR_MESSAGE);
    } finally {
      setIsLoading(false);

      if (window.innerWidth < HISTORY_MOBILE_FILTER_MAX_WIDTH_IN_PIXELS) {
        setIsFilterOpen(false);
        setOpenDateField(null);
      }
    }
  }

  async function resetFilters(): Promise<void> {
    const defaultFilters: HistoryFilters = {
      dateInitial: sevenDaysAgo,
      dateFinal: today,
      typeFilter: HISTORY_DEFAULT_TYPE_FILTER,
      statusFilter: HISTORY_DEFAULT_STATUS_FILTER,
    };

    setDateInitial(defaultFilters.dateInitial);
    setDateFinal(defaultFilters.dateFinal);
    setTypeFilter(defaultFilters.typeFilter);
    setStatusFilter(defaultFilters.statusFilter);
    saveFilter(defaultFilters);
    setIsLoading(true);

    try {
      const historyRecords = await fetchHistory(defaultFilters);
      setRecords(historyRecords);
    } catch {
      return;
    } finally {
      setIsLoading(false);
    }
  }

  const isFilterModified =
    dateInitial !== sevenDaysAgo ||
    dateFinal !== today ||
    typeFilter !== HISTORY_DEFAULT_TYPE_FILTER ||
    statusFilter !== '';

  const displayRecords = [...records].sort((firstRecord, secondRecord) => {
    const groupDifference = compareForDisplay(firstRecord, secondRecord);

    if (groupDifference !== 0) return groupDifference;

    return compareRecordsByDate(firstRecord, secondRecord);
  });

  return (
    <div style={{ paddingBottom: '21px' }}>
      <div style={{ marginBottom: '21px' }}>
        <p className="text-muted mb-0" style={{ fontSize: '14px' }}>
          Acompanhe seu histórico completo
          <br className="_br-mobile" /> e visualize consultas anteriores.
        </p>
      </div>

      <div
        className="card mb-2"
        style={{
          background: 'linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%)',
          border: '1px solid #e3f2fd',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        }}
      >
        <div className="card-body _filter-card-body">
          <div
            className="_filter-card-header"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              cursor: 'pointer',
              userSelect: 'none',
              padding: '0 16px',
              minHeight: '46px',
            }}
            onClick={() => {
              setIsFilterOpen((isOpen) => !isOpen);
              setOpenDateField(null);
            }}
          >
            <h6
              style={{
                margin: 0,
                fontWeight: 600,
                color: 'var(--primary, #0052ff)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <IconEvent /> {isFilterOpen ? 'Filtros de Pesquisa' : 'Procurar consultas'}
            </h6>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#aaa', fontSize: '13px' }}>
              {!isFilterOpen && 'Toque para abrir'}
              <IconChevronDown open={isFilterOpen} />
            </span>
          </div>

          {isFilterOpen && (
            <div style={{ padding: '0 16px 16px' }}>
              <div className="_hist-filter-row">
                <div className="_hist-filter-date">
                  <label
                    className="form-label"
                    style={{
                      fontSize: '13px',
                      color: 'var(--primary,#0052ff)',
                      marginBottom: '4px',
                      display: 'block',
                    }}
                  >
                    Data inicial
                  </label>
                  <HistoryDateField
                    label="Data inicial"
                    value={dateInitial}
                    onChange={setDateInitial}
                    isOpen={openDateField === 'initial'}
                    onOpenChange={(isOpen) => setOpenDateField(isOpen ? 'initial' : null)}
                  />
                </div>

                <div className="_hist-filter-date">
                  <label
                    className="form-label"
                    style={{
                      fontSize: '13px',
                      color: 'var(--primary,#0052ff)',
                      marginBottom: '4px',
                      display: 'block',
                    }}
                  >
                    Data final
                  </label>
                  <HistoryDateField
                    label="Data final"
                    value={dateFinal}
                    onChange={setDateFinal}
                    isOpen={openDateField === 'final'}
                    onOpenChange={(isOpen) => setOpenDateField(isOpen ? 'final' : null)}
                  />
                </div>

                <div className="_hist-filter-type">
                  <label
                    className="form-label"
                    style={{
                      fontSize: '13px',
                      color: 'var(--primary,#0052ff)',
                      marginBottom: '4px',
                      display: 'block',
                    }}
                  >
                    Tipo de consulta
                  </label>
                  <TypeSelect
                    value={typeFilter}
                    onChange={(value) => {
                      setTypeFilter(value);

                      if (value === 'emergency') setStatusFilter('FINISHED');
                    }}
                  />
                </div>

                <div className="_hist-filter-status">
                  <label
                    className="form-label"
                    style={{
                      fontSize: '13px',
                      color: 'var(--primary,#0052ff)',
                      marginBottom: '4px',
                      display: 'block',
                    }}
                  >
                    Status
                  </label>
                  <StatusSelect value={statusFilter} onChange={setStatusFilter} disabled={typeFilter === 'emergency'} />
                </div>

                <div
                  className="_hist-filter-actions"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    alignSelf: 'flex-end',
                    flexShrink: 0,
                  }}
                >
                  <button
                    disabled={isLoading}
                    onClick={applyFilter}
                    className={`_hist-filter-btn${isLoading ? '' : ' _ct-gradient'}`}
                    style={{
                      padding: '0 20px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: isLoading ? 'default' : 'pointer',
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#fff',
                      background: isLoading ? '#e0e0e0' : 'linear-gradient(135deg, #0052ff 0%, #00b7ff 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isLoading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm"
                          style={{ width: '14px', height: '14px', borderWidth: '2px' }}
                        />
                        Buscando...
                      </>
                    ) : (
                      <>
                        <IconEvent /> Filtrar
                      </>
                    )}
                  </button>
                  {isFilterModified && (
                    <button
                      onClick={resetFilters}
                      style={{
                        height: '32px',
                        borderRadius: '8px',
                        whiteSpace: 'nowrap',
                        border: '1px solid #d8d6de',
                        background: '#fff',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontWeight: 500,
                        color: '#6e6b7b',
                        padding: '0 16px',
                      }}
                    >
                      Limpar filtro
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="_hist-results" style={{ backgroundColor: 'white', borderRadius: '5px', padding: '15px' }}>
        {fetchError !== null && (
          <div className="alert alert-danger mb-2" style={{ borderRadius: '8px', fontSize: '14px' }}>
            {fetchError}
          </div>
        )}
        {isPageLoading || primeiraCarga ? (
          <SkeletonScreen>
            <div className="row">
              {[0, 1, 2].map((skeletonIndex) => (
                <SkeletonCard key={skeletonIndex} />
              ))}
            </div>
          </SkeletonScreen>
        ) : isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
            <div className="spinner-border text-primary" />
          </div>
        ) : displayRecords.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="row">
            {displayRecords.map((record) => {
              const [appointmentDate, appointmentTime] = (record.appointmentBegin ?? '').split(' ');
              const targetTimezone = timezone.length > 0 ? timezone : getBrowserTimezone();
              const convertedDateTime =
                appointmentDate !== undefined &&
                appointmentDate.length > 0 &&
                appointmentTime !== undefined &&
                !isSameTimezoneAsBrazil(targetTimezone)
                  ? convertAppointmentDateTime(appointmentDate, appointmentTime, targetTimezone)
                  : null;
              const hasDateChanged = convertedDateTime !== null && convertedDateTime.date !== appointmentDate;

              return (
                <div key={record.uuid} className="col-12 col-sm-6 col-md-4 mb-2">
                  <div className="card mb-0 h-100" style={{ backgroundColor: '#e9f2fa' }}>
                    <div className="card-body" style={{ padding: '14px', display: 'flex', flexDirection: 'column' }}>
                      <div style={{ marginBottom: '6px' }}>
                        <span style={{ color: '#5e5873' }}>
                          <strong className="hist-label">Tipo: </strong>
                          {record.type === 'scheduled' ? (
                            <>
                              <span className="hist-value _type-mobile">Agendamento com especialista</span>
                              <span className="hist-value _type-desktop">Agendamento especialista</span>
                            </>
                          ) : (
                            <span className="hist-value">{typeLabel(record.type)}</span>
                          )}
                        </span>
                      </div>

                      {record.status !== 'SCHEDULED' &&
                        (record.appointmentBegin !== null || record.appointmentEnd !== null) && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginBottom: '6px' }}>
                            {record.appointmentBegin !== null && (
                              <div className="_hist-datetime" style={{ color: '#777' }}>
                                <strong>Início: </strong>
                                {record.appointmentBegin}
                              </div>
                            )}
                            {record.appointmentEnd !== null && (
                              <div className="_hist-datetime" style={{ color: '#777' }}>
                                <strong>Término: </strong>
                                {record.appointmentEnd}
                              </div>
                            )}
                          </div>
                        )}

                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '3px',
                          marginBottom: '6px',
                          alignItems: 'flex-end',
                        }}
                      >
                        <div style={{ marginTop: '6px', marginBottom: '6px' }}>
                          <StatusBadge status={record.status} />
                        </div>
                        {(record.status === 'CANCELLED' || record.status === 'CANCELED') && (
                          <small style={{ fontSize: '11px', color: '#6e6b7b', textAlign: 'right' }}>
                            Usuário cancelou a consulta
                          </small>
                        )}
                        {record.status === 'UNFINISHED' && (
                          <small style={{ fontSize: '11px', color: '#6e6b7b', textAlign: 'right' }}>
                            Usuário não compareceu à consulta
                          </small>
                        )}
                      </div>

                      <hr style={{ margin: '8px 0', borderColor: 'rgba(0,0,0,0.1)' }} />

                      {record.status === 'SCHEDULED' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                          <p style={{ marginBottom: '4px' }}>
                            <small className="hist-label">
                              <b>Especialidade</b>
                            </small>
                            <br />
                            <span className="hist-value">{record.professional.specialties[0].name}</span>
                          </p>

                          <p style={{ marginBottom: '4px' }}>
                            <small className="hist-label">
                              <b>Origem</b>
                            </small>
                            <br />
                            <span className="hist-value">
                              {record.beneficiaryMedicalReferral !== null ? (
                                <>
                                  Encaminhamento
                                  <br />
                                  <button
                                    onClick={() => setReferralModal(getReferralDetails(record))}
                                    className="_hist-link"
                                    style={{ background: 'none', border: 'none', padding: 0, fontSize: 'inherit' }}
                                  >
                                    Ver encaminhamento
                                  </button>
                                </>
                              ) : (
                                <>
                                  Consulta avulsa
                                  <br />
                                  <button
                                    onClick={() => setPurchaseModal(record)}
                                    className="_hist-link"
                                    style={{ background: 'none', border: 'none', padding: 0, fontSize: 'inherit' }}
                                  >
                                    Detalhes da compra
                                  </button>
                                </>
                              )}
                            </span>
                          </p>

                          {appointmentDate !== undefined &&
                            appointmentDate.length > 0 &&
                            appointmentTime !== undefined && (
                              <p style={{ marginBottom: '4px' }}>
                                <small className="hist-label">
                                  <b>Data e horário da consulta</b>
                                </small>
                                <br />
                                <span className="hist-value">
                                  <span style={{ whiteSpace: 'nowrap' }}>
                                    {appointmentDate} às {appointmentTime}{' '}
                                    <FlagIcon codigo="BR" height={12} style={{ margin: '0 2px' }} />{' '}
                                    <span style={{ color: '#9a9a9a', fontSize: '12px' }}>Sao Paulo (GMT-3)</span>
                                  </span>
                                  {convertedDateTime !== null && (
                                    <>
                                      <br />
                                      <span style={{ fontSize: '12px', color: '#6e6b7b' }}>
                                        no seu horário:
                                        {hasDateChanged ? ` ${convertedDateTime.date} às` : ''}
                                        {convertedDateTime.time}
                                      </span>
                                    </>
                                  )}
                                </span>
                              </p>
                            )}

                          <div
                            className="_hist-card-footer"
                            style={{
                              marginTop: '10px',
                              paddingTop: '10px',
                              borderTop: '1px solid rgba(0,0,0,0.08)',
                              display: 'flex',
                              justifyContent: 'flex-end',
                            }}
                          >
                            <button
                              className="btn btn-primary btn-sm btn-agendar-referral"
                              style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                              onClick={() => router.push('/agendamentos')}
                            >
                              Ver agendamento
                            </button>
                          </div>
                        </div>
                      ) : record.status === 'PENDING' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                          <p style={{ marginBottom: '4px' }}>
                            <small className="hist-label">
                              <b>Especialidade</b>
                            </small>
                            <br />
                            <span className="hist-value">{record.professional.specialties[0].name}</span>
                          </p>

                          <p style={{ marginBottom: '4px' }}>
                            <small className="hist-label">
                              <b>Origem</b>
                            </small>
                            <br />
                            <span className="hist-value">
                              {record.beneficiaryMedicalReferral !== null ? (
                                <>
                                  Encaminhamento
                                  <br />
                                  <button
                                    onClick={() => setReferralModal(getReferralDetails(record))}
                                    className="_hist-link"
                                    style={{ background: 'none', border: 'none', padding: 0, fontSize: 'inherit' }}
                                  >
                                    Ver encaminhamento
                                  </button>
                                </>
                              ) : (
                                <>
                                  Consulta avulsa
                                  <br />
                                  <button
                                    onClick={() => setPurchaseModal(record)}
                                    className="_hist-link"
                                    style={{ background: 'none', border: 'none', padding: 0, fontSize: 'inherit' }}
                                  >
                                    Detalhes da compra
                                  </button>
                                </>
                              )}
                            </span>
                          </p>

                          <div
                            className="_hist-card-footer"
                            style={{
                              marginTop: '10px',
                              paddingTop: '10px',
                              borderTop: '1px solid rgba(0,0,0,0.08)',
                              display: 'flex',
                              justifyContent: 'flex-end',
                            }}
                          >
                            <button
                              className="btn btn-primary btn-sm btn-agendar-referral"
                              style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                              onClick={() => router.push('/schedule/calendar')}
                            >
                              Agendar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                          <p style={{ marginBottom: '4px' }}>
                            <small className="hist-label">
                              <b>Profissional</b>
                            </small>
                            <br />
                            <span className="hist-value">Dr(a) {record.professional.name}</span>
                          </p>

                          <p style={{ marginBottom: '4px' }}>
                            <small className="hist-label">
                              <b>Especialidade</b>
                            </small>
                            <br />
                            <span className="hist-value">{record.professional.specialties[0].name}</span>
                          </p>

                          {record.type === 'scheduled' && (
                            <p style={{ marginBottom: '4px' }}>
                              <small className="hist-label">
                                <b>Origem</b>
                              </small>
                              <br />
                              {record.beneficiaryMedicalReferral !== null ? (
                                <span className="hist-value">
                                  Encaminhamento
                                  <br />
                                  <button
                                    onClick={() => setReferralModal(getReferralDetails(record))}
                                    className="_hist-link"
                                    style={{ background: 'none', border: 'none', padding: 0, fontSize: 'inherit' }}
                                  >
                                    Ver encaminhamento
                                  </button>
                                </span>
                              ) : (
                                <span className="hist-value">
                                  Consulta avulsa
                                  <br />
                                  <button
                                    onClick={() => setPurchaseModal(record)}
                                    className="_hist-link"
                                    style={{ background: 'none', border: 'none', padding: 0, fontSize: 'inherit' }}
                                  >
                                    Detalhes da compra
                                  </button>
                                </span>
                              )}
                            </p>
                          )}

                          {Array.isArray(record.documents) && record.documents.length > 0 && (
                            <DocumentsAccordion documents={record.documents} />
                          )}

                          {record.status === 'FINISHED' && (
                            <div
                              className="_hist-card-footer"
                              style={{
                                marginTop: '10px',
                                paddingTop: '10px',
                                borderTop: '1px solid rgba(0,0,0,0.08)',
                                display: 'flex',
                                justifyContent: 'flex-end',
                              }}
                            >
                              {record.evaluation !== undefined && record.evaluation !== null ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <Stars value={record.evaluation.rating} size={16} />
                                  {record.evaluation.comment.length > 0 && (
                                    <span style={{ fontSize: '11px', color: '#6e6b7b', fontStyle: 'italic' }}>
                                      &quot;{record.evaluation.comment}&quot;
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <button
                                  className="btn btn-outline-primary btn-sm btn-agendar-referral"
                                  onClick={() => setEvaluationTarget(record)}
                                >
                                  ★ Avaliar consulta
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {evaluationTarget !== null && (
        <EvaluationModal
          record={evaluationTarget}
          onClose={() => setEvaluationTarget(null)}
          onSave={(uuid, evaluation) => {
            setRecords((previousRecords) =>
              previousRecords.map((record) => (record.uuid === uuid ? { ...record, evaluation } : record)),
            );
          }}
        />
      )}

      {referralModal !== null && (
        <ModalPortal>
          <div
            style={{ ...MODAL_OVERLAY, zIndex: 10000, background: 'rgba(34,41,47,0.55)', padding: '16px' }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setReferralModal(null);
            }}
          >
            <div
              data-testid="modal-encaminhamento"
              style={{
                background: '#fff',
                borderRadius: '12px',
                width: '100%',
                maxWidth: 420,
                boxShadow: '0 12px 40px rgba(34,41,47,0.25)',
              }}
            >
              <div
                style={{
                  padding: '18px 24px 16px',
                  borderBottom: '1px solid #ebe9f1',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <h5 className="_hist-modal-title">Encaminhamento</h5>
                <button
                  onClick={() => setReferralModal(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#aaa',
                    fontSize: '24px',
                    lineHeight: 1,
                    padding: '0 4px',
                  }}
                >
                  ×
                </button>
              </div>
              <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {referralModal.medico !== null && (
                  <div>
                    <small className="_hist-modal-label">Encaminhado por</small>
                    <p className="_hist-modal-value">Dr(a). {referralModal.medico}</p>
                  </div>
                )}
                {referralModal.createdAt !== undefined && referralModal.createdAt !== null && (
                  <div>
                    <small className="_hist-modal-label">Criado em</small>
                    <p className="_hist-modal-value">{referralModal.createdAt}</p>
                  </div>
                )}
                {referralModal.updatedAt !== undefined && referralModal.updatedAt !== null && (
                  <div>
                    <small className="_hist-modal-label">Atualizado em</small>
                    <p className="_hist-modal-value">{referralModal.updatedAt}</p>
                  </div>
                )}
                {referralModal.medico === null &&
                  (referralModal.createdAt === undefined || referralModal.createdAt === null) &&
                  (referralModal.updatedAt === undefined || referralModal.updatedAt === null) && (
                    <p data-testid="encaminhamento-sem-dados" className="_hist-modal-value">
                      {HISTORY_REFERRAL_MODAL_EMPTY_MESSAGE}
                    </p>
                  )}
              </div>
              <div
                style={{
                  padding: '14px 24px 20px',
                  borderTop: '1px solid #ebe9f1',
                  display: 'flex',
                  justifyContent: 'flex-end',
                }}
              >
                <button
                  className="btn btn-outline-secondary btn-sm _hist-modal-close"
                  onClick={() => setReferralModal(null)}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {purchaseModal !== null && (
        <ModalPortal>
          <div
            style={{ ...MODAL_OVERLAY, zIndex: 10000, background: 'rgba(34,41,47,0.55)', padding: '16px' }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setPurchaseModal(null);
            }}
          >
            <div
              data-testid="modal-compra"
              style={{
                background: '#fff',
                borderRadius: '12px',
                width: '100%',
                maxWidth: 420,
                maxHeight: '100%',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                boxShadow: '0 12px 40px rgba(34,41,47,0.25)',
              }}
            >
              <div
                style={{
                  padding: '18px 24px 16px',
                  borderBottom: '1px solid #ebe9f1',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <EmojiIcon name="carrinho" size={20} />
                  <h5 className="_hist-modal-title">Detalhes da compra</h5>
                </div>
                <button
                  onClick={() => setPurchaseModal(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#aaa',
                    padding: '0 4px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <FeatherIcon icon="X" size={20} />
                </button>
              </div>
              <div
                data-testid="modal-compra-conteudo"
                style={{
                  padding: '20px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  overflowY: 'auto',
                  minHeight: 0,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <EmojiIcon name="estetoscopio" size={18} />
                    <small className="_hist-modal-label">Consulta</small>
                  </div>
                  <p className="_hist-modal-value">
                    Consulta avulsa — {purchaseModal.professional.specialties[0].name}
                  </p>
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <EmojiIcon name="pessoa" size={18} />
                    <small className="_hist-modal-label">Adquirida por</small>
                  </div>
                  <p className="_hist-modal-value">
                    {USER.name} {USER.lastName}
                  </p>
                </div>
                {purchaseModal.purchasedAt !== undefined && purchaseModal.purchasedAt !== null && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <EmojiIcon name="calendario" size={18} />
                      <small className="_hist-modal-label">Data da compra</small>
                    </div>
                    <p className="_hist-modal-value">{purchaseModal.purchasedAt}</p>
                  </div>
                )}
                {purchaseDetails !== null && purchaseDetails.amount.length > 0 && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <EmojiIcon name="dinheiro" size={18} />
                      <small className="_hist-modal-label">Valor pago</small>
                    </div>
                    <p className="_hist-modal-value">{purchaseDetails.amount}</p>
                  </div>
                )}
                {paymentMethod === 'card' && purchaseCard !== null ? (
                  <>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <EmojiIcon name="cartao" size={18} />
                        <small className="_hist-modal-label">Forma de pagamento</small>
                      </div>
                      <p className="_hist-modal-value">Cartão de crédito</p>
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <EmojiIcon name="cartao" size={18} />
                        <small className="_hist-modal-label">Cartão utilizado</small>
                      </div>
                      <p className="_hist-modal-value">
                        {purchaseCard.brand} •••• {purchaseCard.last4}
                      </p>
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <EmojiIcon name="documento" size={18} />
                        <small className="_hist-modal-label">Parcelamento</small>
                      </div>
                      <p className="_hist-modal-value">{purchaseCard.installments}</p>
                    </div>
                  </>
                ) : paymentMethod === 'pix' ? (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <EmojiIcon name="raio" size={18} />
                      <small className="_hist-modal-label">Forma de pagamento</small>
                    </div>
                    <p className="_hist-modal-value">Pix</p>
                  </div>
                ) : null}
                {purchaseDetails !== null && purchaseDetails.status.length > 0 && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <EmojiIcon name="confirmado" size={18} />
                      <small className="_hist-modal-label">Status do pagamento</small>
                    </div>
                    <div
                      style={{
                        marginTop: '4px',
                        display: 'grid',
                        gridTemplateColumns: 'auto 1fr',
                        columnGap: '8px',
                        rowGap: '6px',
                      }}
                    >
                      <p className="_hist-modal-value" style={{ color: '#28c76f', fontWeight: 600, margin: 0 }}>
                        {purchaseDetails.status}
                      </p>
                      {purchaseDetails.invoiceUrl.length > 0 && (
                        <a
                          className="_hist-invoice-link"
                          style={{ gridColumn: '2', gridRow: '2', justifySelf: 'start' }}
                          href={documentUrl(purchaseDetails.invoiceUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          NOTA FISCAL
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div
                style={{
                  padding: '14px 24px 20px',
                  borderTop: '1px solid #ebe9f1',
                  display: 'flex',
                  justifyContent: 'flex-end',
                }}
              >
                <button
                  className="btn btn-outline-secondary btn-sm _hist-modal-close"
                  onClick={() => setPurchaseModal(null)}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
