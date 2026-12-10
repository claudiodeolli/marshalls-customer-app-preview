'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import CancelDialog from '@/components/features/agendamentos/CancelDialog';
import EmptyState from '@/components/features/agendamentos/EmptyState';
import { IconAdd, IconArticle, IconClock, IconDoctor, IconHospital } from '@/components/features/agendamentos/icons';
import SkeletonRow from '@/components/features/agendamentos/SkeletonRow';
import FilterChip from '@/components/features/encaminhamentos/FilterChip';
import {
  MODAL_OVERLAY,
  MODAL_CARD,
  MODAL_BODY,
  MODAL_TEXT_MUTED,
  MODAL_ACTIONS,
  MODAL_BUTTON,
} from '@/components/ui/modalScale';
import Toast from '@/components/ui/Toast';
import type { ToastProps } from '@/components/ui/Toast.interface';
import { generateMockAppointments, mockSpecialties } from '@/data/mockData';
import api from '@/lib/api';
import { useAuth } from '@/lib/AuthContext';
import EmojiIcon from '@/components/ui/EmojiIcon';
import RescheduleDialog from '@/components/features/agendamentos/RescheduleDialog';
import TimezoneSelect from '@/components/features/agendamentos/TimezoneSelect';
import SupportContactDialog from '@/components/features/agendamentos/SupportContactDialog';
import type { SupportContactAction } from '@/components/features/agendamentos/SupportContactDialog.interface';
import { SUPPORT_CONTACT_ACTIONS } from '@/components/features/agendamentos/supportContactMessages';
import FlagIcon from '@/components/ui/FlagIcon';
import SlotChoiceModal from '@/components/features/schedule/SlotChoiceModal';
import { aplicarReagendamentos } from '@/lib/reagendamentos';
import { hasReachedChangeLimit, registerConsultationCancellation } from '@/lib/consultationChanges';
import { getMinutesUntilStart } from '@/lib/appointmentTime';
import ModalPortal from '@/components/ui/ModalPortal';
import usePrimeiraCarga from '@/hooks/usePrimeiraCarga';
import SkeletonScreen from '@/components/ui/SkeletonScreen';
import type { Appointment } from '@/models/appointment.model';
import type { FilterSelectOption } from '@/components/features/encaminhamentos/FilterSelect.interface';
import { IS_MOCK } from '@/constants/environment.constants';
import {
  AGENDAMENTOS_APPOINTMENT_ROUTE,
  AGENDAMENTOS_APPOINTMENT_STORAGE_KEY,
  AGENDAMENTOS_BLOCKED_ENTER_TOOLTIP,
  AGENDAMENTOS_CALENDAR_ROUTE,
  AGENDAMENTOS_CANCEL_BUTTON_STYLE,
  AGENDAMENTOS_CANCEL_REMOVED_TOAST_MESSAGE,
  AGENDAMENTOS_CANCEL_WITH_CREDIT_TOAST_MESSAGE,
  AGENDAMENTOS_CONTACT_CHANNELS_ROUTE,
  AGENDAMENTOS_COUNTDOWN_FONT_SIZE,
  AGENDAMENTOS_COUNTDOWN_TICK_INTERVAL_IN_MILLISECONDS,
  AGENDAMENTOS_DEFAULT_CANCEL_ERROR_MESSAGE,
  AGENDAMENTOS_DEFAULT_FILTER_MIN_WIDTH,
  AGENDAMENTOS_DEFAULT_STATUS_BADGE_COLOR,
  AGENDAMENTOS_DELETE_SUCCESS_TOAST_MESSAGE,
  AGENDAMENTOS_ENTER_BUTTON_SIZE,
  AGENDAMENTOS_ENTER_BUTTON_STYLE,
  AGENDAMENTOS_ENTER_GAP,
  AGENDAMENTOS_ICON_SIZE_IN_PIXELS,
  AGENDAMENTOS_INITIAL_STATUS_FILTER,
  AGENDAMENTOS_MINIMUM_RESCHEDULE_MINUTES,
  AGENDAMENTOS_ORIGIN_EMERGENCY_LABEL,
  AGENDAMENTOS_ORIGIN_REFERRAL_LABEL,
  AGENDAMENTOS_ORIGIN_STANDALONE_LABEL,
  AGENDAMENTOS_PENDING_AVULSA_STORAGE_KEY,
  AGENDAMENTOS_RESCHEDULE_BUTTON_STYLE,
  AGENDAMENTOS_SECONDARY_BUTTON_SIZE,
  AGENDAMENTOS_SECONDARY_STACK_STYLE,
  AGENDAMENTOS_STATUS_BADGE_COLORS,
  AGENDAMENTOS_STATUS_DISPLAY_ORDER,
  AGENDAMENTOS_STATUS_FILTER_OPTIONS,
  AGENDAMENTOS_STATUS_LABELS,
  AGENDAMENTOS_TIMEZONE_OPTIONS,
  AGENDAMENTOS_TOAST_DURATION_IN_MILLISECONDS,
  AGENDAMENTOS_UNLOCK_MINUTES,
} from './agendamentos.constants';
import type {
  AgendFilterSelectProps,
  AppointmentCountdownStage,
  BlockedEnterWrapperProps,
  ConvertedDateTime,
  CountdownIconProps,
  PendingAvulsaAppointment,
} from './agendamentos.interface';

function translateStatus(status: string): string {
  return AGENDAMENTOS_STATUS_LABELS[status] ?? status;
}

function getAppointmentType(appointment: Appointment): string | undefined {
  if (!('type' in appointment)) return undefined;

  return typeof appointment.type === 'string' ? appointment.type : undefined;
}

function getAppointmentOrigin(appointment: Appointment): string {
  const appointmentType = getAppointmentType(appointment);

  if (appointmentType === 'emergency') return AGENDAMENTOS_ORIGIN_EMERGENCY_LABEL;
  if (appointment.beneficiaryMedicalReferral !== null) return AGENDAMENTOS_ORIGIN_REFERRAL_LABEL;

  return AGENDAMENTOS_ORIGIN_STANDALONE_LABEL;
}

function statusRank(status: string): number {
  const statusIndex = AGENDAMENTOS_STATUS_DISPLAY_ORDER.indexOf(status);

  return statusIndex === -1 ? AGENDAMENTOS_STATUS_DISPLAY_ORDER.length : statusIndex;
}

function originRank(appointment: Appointment): number {
  return appointment.beneficiaryMedicalReferral !== null ? 0 : 1;
}

function sortForDisplay(appointments: Appointment[]): Appointment[] {
  return [...appointments].sort((firstAppointment, secondAppointment) => {
    const statusDifference = statusRank(firstAppointment.status) - statusRank(secondAppointment.status);

    if (statusDifference !== 0) return statusDifference;

    const originDifference = originRank(firstAppointment) - originRank(secondAppointment);

    if (originDifference !== 0) return originDifference;

    return getMinutesUntilStart(secondAppointment) - getMinutesUntilStart(firstAppointment);
  });
}

function getBrowserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

function isSameTimezoneAsBrazil(timezone: string): boolean {
  const comparedTimezone = timezone.length > 0 ? timezone : getBrowserTimezone();

  try {
    const referenceDate = new Date('2024-07-01T12:00:00Z');
    const readHour = (zone: string): number =>
      parseInt(
        new Intl.DateTimeFormat('en', { timeZone: zone, hour: 'numeric', hour12: false })
          .formatToParts(referenceDate)
          .find((datePart) => datePart.type === 'hour')?.value ?? '0',
        10,
      );

    return readHour('America/Sao_Paulo') === readHour(comparedTimezone);
  } catch {
    return false;
  }
}

function convertDateTime(dateText: string, timeText: string, timezone: string): ConvertedDateTime | null {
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

function getCountdownStage(minutes: number): AppointmentCountdownStage {
  if (minutes <= AGENDAMENTOS_UNLOCK_MINUTES) return 'unlocked';
  if (minutes < 60) return 'minutes';

  const hours = Math.floor(minutes / 60);

  if (hours <= 23) return 'hours';
  if (hours === 24) return 'tomorrow';

  return 'days';
}

function CountdownIcon({ minutes }: CountdownIconProps): ReactElement {
  const stage = getCountdownStage(minutes);
  const shouldShowCalendar = stage === 'days' || stage === 'tomorrow';

  return <EmojiIcon name={shouldShowCalendar ? 'calendario' : 'relogio'} size={AGENDAMENTOS_ICON_SIZE_IN_PIXELS} />;
}

function daysUntil(minutes: number): number {
  return Math.ceil(Math.floor(minutes / 60) / 24);
}

function getCountdownText(minutes: number): string {
  const stage = getCountdownStage(minutes);

  if (stage === 'unlocked' || stage === 'minutes') {
    return `Sua consulta começa em ${Math.max(minutes, 0)} minutos!`;
  }

  if (stage === 'hours') {
    const hours = Math.floor(minutes / 60);

    return `Sua consulta será daqui a ${hours} hora${hours > 1 ? 's' : ''}!`;
  }

  if (stage === 'tomorrow') return 'Sua consulta é amanhã!';

  return `Sua consulta será em ${daysUntil(minutes)} dias!`;
}

function canReschedule(minutes: number): boolean {
  return minutes >= AGENDAMENTOS_MINIMUM_RESCHEDULE_MINUTES;
}

function keepsPaidCredit(appointment: Appointment): boolean {
  if (appointment.beneficiaryMedicalReferral !== null) return false;

  return canReschedule(getMinutesUntilStart(appointment));
}

function readApiErrorMessage(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) return null;
  if (!('response' in error)) return null;

  const errorResponse = error.response;

  if (typeof errorResponse !== 'object' || errorResponse === null) return null;
  if (!('data' in errorResponse)) return null;

  const errorData = errorResponse.data;

  if (typeof errorData !== 'object' || errorData === null) return null;
  if (!('message' in errorData)) return null;

  return typeof errorData.message === 'string' ? errorData.message : null;
}

function getCancelErrorMessage(error: unknown): string {
  const responseMessage = readApiErrorMessage(error);

  if (responseMessage !== null) return responseMessage;
  if (error instanceof Error) return error.toString();

  return AGENDAMENTOS_DEFAULT_CANCEL_ERROR_MESSAGE;
}

function BlockedEnterWrapper({
  appointment,
  canEnter,
  onBlockedClick,
  style,
  children,
}: BlockedEnterWrapperProps): ReactElement {
  if (canEnter) return <span style={{ display: 'block', ...style }}>{children}</span>;

  return (
    <span className="_blocked-enter" onClick={onBlockedClick} style={style}>
      {children}
      <span className="_blocked-tip" role="tooltip" id={`entrar-bloqueado-${appointment.uuid}`}>
        {AGENDAMENTOS_BLOCKED_ENTER_TOOLTIP}
      </span>
    </span>
  );
}

function AgendFilterSelect({
  value,
  onChange,
  minWidth = AGENDAMENTOS_DEFAULT_FILTER_MIN_WIDTH,
}: AgendFilterSelectProps): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const filterContainerRef = useRef<HTMLDivElement | null>(null);
  const selectedOption: FilterSelectOption =
    AGENDAMENTOS_STATUS_FILTER_OPTIONS.find((option) => option.value === value) ??
    AGENDAMENTOS_STATUS_FILTER_OPTIONS[0];

  useEffect(() => {
    function handlePointerDown(event: MouseEvent): void {
      if (filterContainerRef.current === null) return;
      if (!(event.target instanceof Node)) return;
      if (filterContainerRef.current.contains(event.target)) return;

      setIsOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);

    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  return (
    <div ref={filterContainerRef} style={{ position: 'relative', minWidth }}>
      <button
        type="button"
        onClick={() => setIsOpen((isCurrentlyOpen) => !isCurrentlyOpen)}
        style={{
          width: '100%',
          height: '42px',
          border: '1px solid #d8d6de',
          borderRadius: '12px',
          background: '#fff',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 12px',
          fontSize: '14px',
          color: '#6e6b7b',
        }}
      >
        <FilterChip label={selectedOption.label} color={selectedOption.color} />
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" style={{ flexShrink: 0, marginLeft: 6 }}>
          <path d="M1 1l4 4 4-4" stroke="#6e6b7b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {isOpen && (
        <div
          className="_dropdown-enter"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            background: '#fff',
            border: '1px solid #d8d6de',
            borderRadius: '12px',
            boxShadow: '0 4px 24px rgba(34,41,47,0.12)',
            zIndex: 9999,
            overflow: 'hidden',
          }}
        >
          {AGENDAMENTOS_STATUS_FILTER_OPTIONS.map((option) => (
            <div
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              style={{
                padding: '8px 14px',
                cursor: 'pointer',
                background: value === option.value ? '#f3f2f7' : '#fff',
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.background = '#f3f2f7';
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.background = value === option.value ? '#f3f2f7' : '#fff';
              }}
            >
              <FilterChip label={option.label} color={option.color} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AgendamentosPage(): ReactElement {
  const router = useRouter();
  const { user } = useAuth();

  const [statusFilter, setStatusFilter] = useState(AGENDAMENTOS_INITIAL_STATUS_FILTER);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [newDateTarget, setNewDateTarget] = useState<Appointment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [timezone, setTimezone] = useState('');
  const [toast, setToast] = useState<ToastProps>({ visible: false, message: '', type: 'success' });
  const [pendingAvulsa, setPendingAvulsa] = useState<PendingAvulsaAppointment | null>(null);
  const [isTimezoneTooltipOpen, setIsTimezoneTooltipOpen] = useState(false);
  const [isBlockedEnterTooltipOpen, setIsBlockedEnterTooltipOpen] = useState(false);
  const [supportAction, setSupportAction] = useState<SupportContactAction | null>(null);
  const [, setCountdownTick] = useState(0);
  const primeiraCarga = usePrimeiraCarga();
  const statusFilterRef = useRef(AGENDAMENTOS_INITIAL_STATUS_FILTER);

  useEffect(() => {
    statusFilterRef.current = statusFilter;
  }, [statusFilter]);

  useEffect(() => {
    const browserTimezone = getBrowserTimezone();

    if (AGENDAMENTOS_TIMEZONE_OPTIONS.some((option) => option.value === browserTimezone)) setTimezone(browserTimezone);

    const storedPendingAvulsa = localStorage.getItem(AGENDAMENTOS_PENDING_AVULSA_STORAGE_KEY);

    if (storedPendingAvulsa !== null) {
      try {
        setPendingAvulsa(JSON.parse(storedPendingAvulsa) as PendingAvulsaAppointment);
      } catch {
        setPendingAvulsa(null);
      }
    }

    const countdownTimer = setInterval(
      () => setCountdownTick((currentTick) => currentTick + 1),
      AGENDAMENTOS_COUNTDOWN_TICK_INTERVAL_IN_MILLISECONDS,
    );

    return () => clearInterval(countdownTimer);
  }, []);

  const loadAppointments = useCallback(async (): Promise<void> => {
    const currentStatusFilter = statusFilterRef.current;
    setIsLoading(true);

    try {
      if (IS_MOCK) {
        const allMockAppointments = aplicarReagendamentos(generateMockAppointments());
        const filteredAppointments =
          currentStatusFilter.length > 0
            ? allMockAppointments.filter((appointment) => appointment.status === currentStatusFilter)
            : allMockAppointments;

        setAppointments(sortForDisplay(filteredAppointments));
        return;
      }

      const beneficiaryUuid = localStorage.getItem('BENEFICIARY_UUID') ?? '';
      const response = await api.get(`/api/schedule/appointments?status=${currentStatusFilter}`, {
        headers: { beneficiaryUuid },
      });
      const responseData: unknown = response.data;

      if (typeof responseData === 'object' && responseData !== null && 'success' in responseData) return;

      setAppointments(sortForDisplay(Array.isArray(responseData) ? (responseData as Appointment[]) : []));
    } catch (requestError) {
      console.error(requestError);
    } finally {
      setIsLoading(false);
      setIsPageLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  function showToast(message: string, type: ToastProps['type'] = 'success'): void {
    setToast({ visible: true, message, type });
    setTimeout(
      () => setToast((previousToast) => ({ ...previousToast, visible: false })),
      AGENDAMENTOS_TOAST_DURATION_IN_MILLISECONDS,
    );
  }

  async function handleCancelConfirm(): Promise<void> {
    if (cancelTarget === null) return;

    setIsCanceling(true);

    try {
      if (IS_MOCK) {
        registerConsultationCancellation(cancelTarget);

        if (keepsPaidCredit(cancelTarget)) {
          setAppointments((previousAppointments) =>
            previousAppointments.map((appointment) =>
              appointment.uuid === cancelTarget.uuid
                ? { ...appointment, status: 'PENDING', cancel: false }
                : appointment,
            ),
          );
          setCancelTarget(null);
          showToast(AGENDAMENTOS_CANCEL_WITH_CREDIT_TOAST_MESSAGE);
          return;
        }

        setAppointments((previousAppointments) =>
          previousAppointments.filter((appointment) => appointment.uuid !== cancelTarget.uuid),
        );
        setCancelTarget(null);
        showToast(AGENDAMENTOS_CANCEL_REMOVED_TOAST_MESSAGE);
        return;
      }

      const beneficiaryUuid = localStorage.getItem('BENEFICIARY_UUID') ?? '';
      const response = await api.delete(`/api/schedule/appointments/${cancelTarget.uuid}`, {
        headers: { beneficiaryUuid },
      });

      if (response.data === true) {
        registerConsultationCancellation(cancelTarget);
        setCancelTarget(null);
        loadAppointments();
        showToast(AGENDAMENTOS_DELETE_SUCCESS_TOAST_MESSAGE);
      }
    } catch (requestError) {
      showToast(getCancelErrorMessage(requestError), 'danger');
    } finally {
      setIsCanceling(false);
    }
  }

  function goToAppointment(appointment: Appointment): void {
    localStorage.setItem(AGENDAMENTOS_APPOINTMENT_STORAGE_KEY, JSON.stringify(appointment));
    router.push(AGENDAMENTOS_APPOINTMENT_ROUTE);
  }

  function handleEnterAppointment(appointment: Appointment): void {
    goToAppointment(appointment);
  }

  function goToNewDate(appointment: Appointment): void {
    const referralUuid = appointment.beneficiaryMedicalReferral?.uuid;
    const specialty = mockSpecialties.find(
      (specialtyOffer) =>
        specialtyOffer.name === (appointment.specialty?.name ?? appointment.professional?.specialties?.[0]?.name),
    );
    const originParameter = referralUuid ? `referral=${referralUuid}` : `avulsaSpec=${specialty?.uuid ?? ''}`;

    router.push(`${AGENDAMENTOS_CALENDAR_ROUTE}?${originParameter}&reagendarDe=${appointment.uuid}`);
  }

  function handleScheduleAppointment(appointment: Appointment): void {
    const referralUuid = appointment.beneficiaryMedicalReferral?.uuid;

    if (referralUuid !== undefined && referralUuid.length > 0) {
      router.push(`${AGENDAMENTOS_CALENDAR_ROUTE}?referral=${referralUuid}`);
      return;
    }

    const specialtyUuid = appointment.specialty?.uuid;

    if (specialtyUuid === undefined) {
      router.push(AGENDAMENTOS_CALENDAR_ROUTE);
      return;
    }

    router.push(`${AGENDAMENTOS_CALENDAR_ROUTE}?avulsaSpec=${specialtyUuid}`);
  }

  function openRescheduleDialog(appointment: Appointment): void {
    if (hasReachedChangeLimit(appointment)) {
      setSupportAction(SUPPORT_CONTACT_ACTIONS.reschedule);
      return;
    }

    setRescheduleTarget(appointment);
  }

  function openCancelDialog(appointment: Appointment): void {
    if (hasReachedChangeLimit(appointment)) {
      setSupportAction(SUPPORT_CONTACT_ACTIONS.cancel);
      return;
    }

    setCancelTarget(appointment);
  }

  function openSupportChannel(): void {
    setSupportAction(null);
    router.push(AGENDAMENTOS_CONTACT_CHANNELS_ROUTE);
  }

  function rescheduleToNewDate(): void {
    if (newDateTarget === null) return;

    goToNewDate(newDateTarget);
  }

  return (
    <div style={{ paddingBottom: '21px' }}>
      <div className="mb-2">
        <p className="text-muted mb-0" style={{ fontSize: '14px' }}>
          Gerencie seus agendamentos
          <br className="_mob-break" /> médicos e agende novas consultas.
        </p>
      </div>

      <div
        className="alert mb-2"
        style={{
          background: '#eef3ff',
          border: '1px solid #c7d8ff',
          borderRadius: '10px',
          fontSize: '13px',
          color: '#3b5bdb',
          padding: '12px 16px',
        }}
      >
        <div className="d-none d-xl-block">
          <strong>Como funciona o agendamento:</strong>
          <ul className="_agend-rules-list">
            <li>
              Se você foi encaminhado(a) a um especialista por um médico do <strong>Pronto Atendimento</strong>, pode
              agendar aqui <strong>sem custos adicionais</strong>.
            </li>
            <li>
              Caso não possua encaminhamento, você também pode adquirir uma <strong>consulta avulsa</strong> com a
              especialidade desejada.
            </li>
          </ul>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginRight: 5 }}>
              <div className="_agend-tz-field">
                <div className="_agend-tz-label">
                  <small>Fuso horário da nova consulta</small>
                  <button
                    type="button"
                    className="_agend-tz-help"
                    aria-label="Saiba mais sobre o fuso horário da nova consulta"
                    onClick={() => setIsTimezoneTooltipOpen(true)}
                  >
                    ?
                  </button>
                </div>
                <TimezoneSelect options={AGENDAMENTOS_TIMEZONE_OPTIONS} value={timezone} onChange={setTimezone} />
              </div>
              <button
                className="btn btn-primary _agend-new-btn"
                onClick={() => router.push(AGENDAMENTOS_CALENDAR_ROUTE)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  fontWeight: 700,
                  fontSize: '13px',
                  whiteSpace: 'nowrap',
                }}
              >
                <IconAdd /> Novo Agendamento
              </button>
            </div>
          </div>
        </div>

        <div className="d-xl-none">
          <strong>Como funciona o agendamento:</strong>
          <ul className="_agend-rules-list">
            <li>
              Se você foi encaminhado(a) a um especialista por um médico do <strong>Pronto Atendimento</strong>, pode
              agendar aqui <strong>sem custos adicionais</strong>.
            </li>
            <li>
              Caso não possua encaminhamento, você também pode adquirir uma <strong>consulta avulsa</strong> com a
              especialidade desejada.
            </li>
          </ul>
        </div>
      </div>

      <div className="d-xl-none card mb-2">
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px 20px' }}>
          <div className="_agend-tz-field">
            <div className="_agend-tz-label">
              <small>Fuso horário da nova consulta</small>
              <button
                type="button"
                className="_agend-tz-help"
                aria-label="Saiba mais sobre o fuso horário da nova consulta"
                onClick={() => setIsTimezoneTooltipOpen(true)}
              >
                ?
              </button>
            </div>
            <TimezoneSelect options={AGENDAMENTOS_TIMEZONE_OPTIONS} value={timezone} onChange={setTimezone} />
          </div>
          <button
            className="btn btn-primary"
            onClick={() => router.push(AGENDAMENTOS_CALENDAR_ROUTE)}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontWeight: 700 }}
          >
            <IconAdd /> Novo Agendamento
          </button>
        </div>
      </div>

      <div className="pb-75 mb-2 _agend-filters" style={{ borderBottom: '1px solid #ddd', paddingBottom: '12px' }}>
        <div className="d-none d-xl-block">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <small style={{ fontWeight: 700, color: '#5e5873', fontSize: '13px' }}>Filtrar consultas</small>
          </div>
          <div className="d-flex align-items-center flex-wrap" style={{ gap: '10px' }}>
            <AgendFilterSelect value={statusFilter} onChange={setStatusFilter} minWidth="220px" />
            <button
              className="btn btn-outline-secondary"
              onClick={loadAppointments}
              disabled={isLoading}
              style={{ height: '42px', whiteSpace: 'nowrap' }}
            >
              {isLoading ? (
                <span
                  className="spinner-border spinner-border-sm"
                  style={{ width: '14px', height: '14px', borderWidth: '2px' }}
                />
              ) : (
                'Buscar'
              )}
            </button>
          </div>
        </div>

        <div className="d-xl-none">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <small style={{ fontWeight: 700, color: '#5e5873', fontSize: '13px' }}>Filtrar consultas</small>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AgendFilterSelect value={statusFilter} onChange={setStatusFilter} />
            <button
              className="btn btn-outline-secondary"
              onClick={loadAppointments}
              disabled={isLoading}
              style={{ height: '42px', whiteSpace: 'nowrap' }}
            >
              {isLoading ? (
                <span
                  className="spinner-border spinner-border-sm"
                  style={{ width: '14px', height: '14px', borderWidth: '2px' }}
                />
              ) : (
                'Buscar'
              )}
            </button>
          </div>
        </div>
      </div>

      {pendingAvulsa !== null && (
        <div className="card mb-2" style={{ border: '1.5px solid #ffe0a3', background: '#fffbf2' }}>
          <div
            className="card-body"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ fontWeight: 700, fontSize: 16, color: '#5e5873' }}>{pendingAvulsa.name}</span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#ff9f43',
                    background: '#fff4e5',
                    borderRadius: 12,
                    padding: '2px 10px',
                  }}
                >
                  Aguardando agendamento
                </span>
              </div>
              <p style={{ fontSize: 13, color: '#6e6b7b', margin: 0 }}>
                Consulta avulsa — R$ {(pendingAvulsa.price ?? 0).toFixed(2).replace('.', ',')}
              </p>
              <p style={{ fontSize: 12, color: '#b9b9c3', margin: '4px 0 0' }}>
                Pagamento confirmado · Escolha uma data e horário quando quiser
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <button
                className="btn btn-primary btn-sm"
                style={{ borderRadius: 24, fontWeight: 700, whiteSpace: 'nowrap' }}
                onClick={() => router.push(`${AGENDAMENTOS_CALENDAR_ROUTE}?avulsaSpec=${pendingAvulsa.uuid}`)}
              >
                Agendar agora
              </button>
              <button
                className="btn btn-outline-secondary btn-sm"
                style={{ borderRadius: 24, whiteSpace: 'nowrap' }}
                onClick={() => {
                  setPendingAvulsa(null);
                  localStorage.removeItem(AGENDAMENTOS_PENDING_AVULSA_STORAGE_KEY);
                }}
              >
                Dispensar
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ marginTop: '14px' }}>
        {isPageLoading || primeiraCarga ? (
          <SkeletonScreen>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[0, 1, 2].map((skeletonIndex) => (
                <SkeletonRow key={skeletonIndex} />
              ))}
            </div>
          </SkeletonScreen>
        ) : appointments.length === 0 ? (
          <EmptyState />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {appointments.map((appointment) => {
              const badgeColor =
                AGENDAMENTOS_STATUS_BADGE_COLORS[appointment.status] ?? AGENDAMENTOS_DEFAULT_STATUS_BADGE_COLOR;
              const targetTimezone = timezone.length > 0 ? timezone : getBrowserTimezone();
              const convertedDateTime =
                !isSameTimezoneAsBrazil(targetTimezone) &&
                appointment.detail?.date !== undefined &&
                appointment.detail?.from !== undefined
                  ? convertDateTime(appointment.detail.date, appointment.detail.from, targetTimezone)
                  : null;
              const hasDateChanged = convertedDateTime !== null && convertedDateTime.date !== appointment.detail?.date;
              const minutesUntilStart = appointment.status === 'SCHEDULED' ? getMinutesUntilStart(appointment) : -1;
              const isEnterUnlocked = minutesUntilStart <= AGENDAMENTOS_UNLOCK_MINUTES;

              return (
                <div
                  key={appointment.uuid}
                  className="card mb-0"
                  style={{ transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out' }}
                  onMouseEnter={(event) => {
                    event.currentTarget.style.transform = 'translateY(-2px)';
                    event.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)';
                  }}
                  onMouseLeave={(event) => {
                    event.currentTarget.style.transform = '';
                    event.currentTarget.style.boxShadow = '';
                  }}
                >
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start _appt-card-row">
                      <div className="_appt-card-info" style={{ flex: 1 }}>
                        <div className="d-flex align-items-center mb-50" style={{ color: 'var(--primary, #0052ff)' }}>
                          <span style={{ marginRight: '8px', flexShrink: 0 }}>
                            <IconDoctor />
                          </span>
                          <span style={{ fontWeight: 600, fontSize: '16px' }}>
                            Dr(a). {appointment.professional?.name}
                          </span>
                        </div>

                        <div className="d-flex align-items-center mb-50" style={{ color: '#5e5873' }}>
                          <span style={{ marginRight: '8px', flexShrink: 0, color: '#6e6b7b' }}>
                            <IconHospital />
                          </span>
                          <span style={{ fontSize: '14px' }}>
                            <strong>Especialidade:</strong> {appointment.specialty?.name}
                          </span>
                        </div>

                        <div className="mb-50" style={{ fontSize: '13px', color: '#6e6b7b' }}>
                          <strong>Origem: </strong>
                          {getAppointmentOrigin(appointment)}
                        </div>

                        <div className="d-flex align-items-start mb-50" style={{ color: '#6e6b7b' }}>
                          <span style={{ marginRight: '8px', flexShrink: 0, marginTop: '2px' }}>
                            <IconClock />
                          </span>
                          <div>
                            <div
                              style={{
                                fontSize: '14px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                flexWrap: 'wrap',
                                color: '#5e5873',
                              }}
                            >
                              {appointment.detail?.date !== undefined && appointment.detail.date.length > 0 ? (
                                <>
                                  {appointment.detail.date} às <strong>{appointment.detail.from}</strong>
                                  <FlagIcon codigo="BR" height={12} style={{ margin: '0 2px' }} />
                                  <span style={{ color: '#9a9a9a', fontSize: '13px' }}>Sao Paulo (GMT-3)</span>
                                </>
                              ) : (
                                <span style={{ color: '#9a9a9a' }}>Data e horário ainda não escolhidos</span>
                              )}
                            </div>
                            {convertedDateTime !== null && (
                              <div style={{ fontSize: '13px', marginTop: '2px', color: '#5e5873' }}>
                                no seu horário:{hasDateChanged ? ` ${convertedDateTime.date} às` : ''}{' '}
                                <strong>{convertedDateTime.time}</strong>
                              </div>
                            )}
                          </div>
                        </div>

                        {appointment.beneficiaryMedicalReferral !== null && (
                          <div className="d-flex align-items-center mb-75" style={{ color: '#6e6b7b' }}>
                            <span style={{ marginRight: '8px', flexShrink: 0 }}>
                              <IconArticle />
                            </span>
                            <span style={{ fontSize: '14px', color: '#5e5873' }}>
                              <strong>Encaminhamento criado em:</strong>{' '}
                              {appointment.beneficiaryMedicalReferral.createdAt}
                            </span>
                          </div>
                        )}

                        {appointment.beneficiaryMedicalReferral === null &&
                          appointment.createdAt !== undefined &&
                          appointment.createdAt.length > 0 &&
                          appointment.status === 'SCHEDULED' && (
                            <div className="d-flex align-items-center mb-75" style={{ color: '#6e6b7b' }}>
                              <span style={{ marginRight: '8px', flexShrink: 0 }}>
                                <IconArticle />
                              </span>
                              <span style={{ fontSize: '14px', color: '#5e5873' }}>
                                <strong>Consulta adquirida em:</strong> {appointment.createdAt}
                              </span>
                            </div>
                          )}

                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            border: `1px solid ${badgeColor}`,
                            borderRadius: '20px',
                            color: badgeColor,
                            fontSize: '11px',
                            fontWeight: 700,
                            lineHeight: 1.4,
                            background: `${badgeColor}1f`,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {translateStatus(appointment.status)}
                        </span>
                        {appointment.status === 'CANCELED' && (
                          <div style={{ fontSize: '11px', color: '#6e6b7b', marginTop: '3px' }}>
                            Usuário cancelou a consulta.
                          </div>
                        )}
                        {appointment.status === 'UNFINISHED' && (
                          <div style={{ fontSize: '11px', color: '#6e6b7b', marginTop: '3px' }}>
                            Usuário não compareceu à consulta.
                          </div>
                        )}

                        {appointment.status === 'SCHEDULED' && (
                          <div
                            className="d-xl-none"
                            style={{
                              marginTop: '16px',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                            }}
                          >
                            <span
                              data-testid="countdown"
                              style={{
                                fontSize: AGENDAMENTOS_COUNTDOWN_FONT_SIZE,
                                color: '#5e5873',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px',
                                width: AGENDAMENTOS_ENTER_BUTTON_SIZE.width,
                                maxWidth: '100%',
                                justifyContent: 'center',
                              }}
                            >
                              <CountdownIcon minutes={minutesUntilStart} /> {getCountdownText(minutesUntilStart)}
                            </span>
                            {isEnterUnlocked && (
                              <div
                                data-testid="ready-to-enter"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  width: AGENDAMENTOS_ENTER_BUTTON_SIZE.width,
                                  maxWidth: '100%',
                                  justifyContent: 'center',
                                  marginTop: '8px',
                                  fontSize: AGENDAMENTOS_COUNTDOWN_FONT_SIZE,
                                  color: '#28c76f',
                                  fontWeight: 600,
                                }}
                              >
                                <EmojiIcon name="circuloVerde" size={AGENDAMENTOS_ICON_SIZE_IN_PIXELS} />
                                Você já pode entrar!
                              </div>
                            )}
                            <BlockedEnterWrapper
                              appointment={appointment}
                              canEnter={isEnterUnlocked}
                              onBlockedClick={() => setIsBlockedEnterTooltipOpen(true)}
                              style={{
                                width: AGENDAMENTOS_ENTER_BUTTON_SIZE.width,
                                maxWidth: '100%',
                                marginTop: AGENDAMENTOS_ENTER_GAP,
                                marginBottom: AGENDAMENTOS_ENTER_GAP,
                              }}
                            >
                              <button
                                className="btn btn-success btn-sm"
                                disabled={!isEnterUnlocked}
                                onClick={() => handleEnterAppointment(appointment)}
                                aria-describedby={isEnterUnlocked ? undefined : `entrar-bloqueado-${appointment.uuid}`}
                                style={{
                                  ...AGENDAMENTOS_ENTER_BUTTON_STYLE,
                                  pointerEvents: isEnterUnlocked ? 'auto' : 'none',
                                }}
                              >
                                Entrar no atendimento
                              </button>
                            </BlockedEnterWrapper>
                            <div style={AGENDAMENTOS_SECONDARY_STACK_STYLE}>
                              {canReschedule(minutesUntilStart) ? (
                                <button
                                  className="btn btn-sm _card-btn-reagendar"
                                  style={AGENDAMENTOS_RESCHEDULE_BUTTON_STYLE}
                                  onClick={() => openRescheduleDialog(appointment)}
                                >
                                  Reagendar
                                </button>
                              ) : (
                                <div
                                  aria-hidden="true"
                                  data-testid="reagendar-placeholder"
                                  style={{
                                    height: AGENDAMENTOS_SECONDARY_BUTTON_SIZE.height,
                                    width: AGENDAMENTOS_SECONDARY_BUTTON_SIZE.width,
                                    maxWidth: '100%',
                                  }}
                                />
                              )}
                              {appointment.cancel && (
                                <button
                                  className="btn btn-sm _card-btn-cancelar"
                                  style={AGENDAMENTOS_CANCEL_BUTTON_STYLE}
                                  onClick={() => openCancelDialog(appointment)}
                                >
                                  Cancelar
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {appointment.status === 'PENDING' && (
                          <div className="d-xl-none" style={{ marginTop: '16px' }}>
                            <button
                              className="btn btn-success btn-sm"
                              style={{
                                width: '100%',
                                height: AGENDAMENTOS_SECONDARY_BUTTON_SIZE.height,
                                padding: '0 12px',
                              }}
                              onClick={() => handleScheduleAppointment(appointment)}
                            >
                              Agendar
                            </button>
                          </div>
                        )}
                      </div>

                      {appointment.status === 'SCHEDULED' && (
                        <div
                          className="d-none d-xl-flex flex-column _appt-card-actions"
                          style={{
                            gap: '8px',
                            marginLeft: '16px',
                            flexShrink: 0,
                            minWidth: AGENDAMENTOS_ENTER_BUTTON_SIZE.width,
                            alignItems: 'center',
                          }}
                        >
                          <span
                            data-testid="countdown"
                            style={{
                              fontSize: AGENDAMENTOS_COUNTDOWN_FONT_SIZE,
                              color: '#5e5873',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '5px',
                              justifyContent: 'center',
                              width: AGENDAMENTOS_ENTER_BUTTON_SIZE.width,
                              maxWidth: '100%',
                            }}
                          >
                            <CountdownIcon minutes={minutesUntilStart} /> {getCountdownText(minutesUntilStart)}
                          </span>
                          {isEnterUnlocked && (
                            <div
                              data-testid="ready-to-enter"
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                                width: AGENDAMENTOS_ENTER_BUTTON_SIZE.width,
                                maxWidth: '100%',
                                fontSize: AGENDAMENTOS_COUNTDOWN_FONT_SIZE,
                                color: '#28c76f',
                                fontWeight: 600,
                              }}
                            >
                              <EmojiIcon name="circuloVerde" size={AGENDAMENTOS_ICON_SIZE_IN_PIXELS} />
                              Você já pode entrar!
                            </div>
                          )}
                          <BlockedEnterWrapper
                            appointment={appointment}
                            canEnter={isEnterUnlocked}
                            onBlockedClick={() => setIsBlockedEnterTooltipOpen(true)}
                            style={{
                              width: AGENDAMENTOS_ENTER_BUTTON_SIZE.width,
                              maxWidth: '100%',
                              marginBottom: AGENDAMENTOS_ENTER_GAP,
                            }}
                          >
                            <button
                              className="btn btn-success _contact-btn"
                              disabled={!isEnterUnlocked}
                              onClick={() => handleEnterAppointment(appointment)}
                              aria-describedby={isEnterUnlocked ? undefined : `entrar-bloqueado-${appointment.uuid}`}
                              style={{
                                ...AGENDAMENTOS_ENTER_BUTTON_STYLE,
                                pointerEvents: isEnterUnlocked ? 'auto' : 'none',
                              }}
                            >
                              Entrar no atendimento
                            </button>
                          </BlockedEnterWrapper>
                          <div style={AGENDAMENTOS_SECONDARY_STACK_STYLE}>
                            {canReschedule(minutesUntilStart) ? (
                              <button
                                className="btn _card-btn-reagendar"
                                style={AGENDAMENTOS_RESCHEDULE_BUTTON_STYLE}
                                onClick={() => openRescheduleDialog(appointment)}
                              >
                                Reagendar
                              </button>
                            ) : (
                              <div
                                aria-hidden="true"
                                data-testid="reagendar-placeholder"
                                style={{
                                  height: AGENDAMENTOS_SECONDARY_BUTTON_SIZE.height,
                                  width: AGENDAMENTOS_SECONDARY_BUTTON_SIZE.width,
                                  maxWidth: '100%',
                                }}
                              />
                            )}
                            {appointment.cancel && (
                              <button
                                className="btn _card-btn-cancelar"
                                onClick={() => openCancelDialog(appointment)}
                                style={AGENDAMENTOS_CANCEL_BUTTON_STYLE}
                              >
                                Cancelar
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {appointment.status === 'PENDING' && (
                        <div
                          className="d-none d-xl-flex flex-column _appt-card-actions"
                          style={{
                            gap: '8px',
                            marginLeft: '16px',
                            flexShrink: 0,
                            minWidth: AGENDAMENTOS_ENTER_BUTTON_SIZE.width,
                            alignItems: 'stretch',
                          }}
                        >
                          <button
                            className="btn btn-success _contact-btn"
                            onClick={() => handleScheduleAppointment(appointment)}
                            style={{
                              height: AGENDAMENTOS_SECONDARY_BUTTON_SIZE.height,
                              padding: '0 12px',
                              alignSelf: 'center',
                              width: AGENDAMENTOS_SECONDARY_BUTTON_SIZE.width,
                              maxWidth: '100%',
                            }}
                          >
                            Agendar
                          </button>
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

      <RescheduleDialog
        appointment={rescheduleTarget}
        onBack={() => setRescheduleTarget(null)}
        onConfirm={() => {
          setNewDateTarget(rescheduleTarget);
          setRescheduleTarget(null);
        }}
      />

      <SlotChoiceModal
        show={newDateTarget !== null}
        testId="reagendar-nova-data"
        mensagem="Escolha uma nova data e horário"
        rotuloPrimario="Escolher agora"
        rotuloSecundario="Cancelar"
        onClose={() => setNewDateTarget(null)}
        onAgendarAgora={rescheduleToNewDate}
        onAgendarDepois={() => setNewDateTarget(null)}
      />

      <CancelDialog
        open={cancelTarget !== null}
        appointment={cancelTarget}
        loading={isCanceling}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelConfirm}
      />

      <SupportContactDialog
        open={supportAction !== null}
        action={supportAction}
        onClose={() => setSupportAction(null)}
        onContactSupport={openSupportChannel}
      />

      {isBlockedEnterTooltipOpen && (
        <ModalPortal>
          <div
            onClick={() => setIsBlockedEnterTooltipOpen(false)}
            style={{
              ...MODAL_OVERLAY,
              zIndex: 9998,
              padding: 24,
            }}
          >
            <div className="card mb-0 _modal-enter _app-modal-card" style={MODAL_CARD}>
              <div className="card-body" style={MODAL_BODY}>
                <p style={{ ...MODAL_TEXT_MUTED, margin: 0 }}>{AGENDAMENTOS_BLOCKED_ENTER_TOOLTIP}</p>
                <div style={MODAL_ACTIONS}>
                  <button
                    className="btn btn-outline-secondary"
                    style={MODAL_BUTTON}
                    onClick={() => setIsBlockedEnterTooltipOpen(false)}
                  >
                    Entendi
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      <Toast {...toast} />

      {isTimezoneTooltipOpen && (
        <ModalPortal>
          <div
            onClick={() => setIsTimezoneTooltipOpen(false)}
            style={{
              ...MODAL_OVERLAY,
              zIndex: 10000,
              background: 'rgba(34,41,47,0.55)',
              padding: '16px',
            }}
          >
            <div
              className="_modal-enter _app-modal-card"
              onClick={(event) => event.stopPropagation()}
              style={{
                background: '#fff',
                borderRadius: 24,
                width: '100%',
                maxWidth: 360,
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
                <h5 style={{ margin: 0, fontWeight: 600, color: '#5e5873', fontSize: 18 }}>
                  Fuso horário da nova consulta
                </h5>
                <button
                  onClick={() => setIsTimezoneTooltipOpen(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#aaa',
                    fontSize: 24,
                    lineHeight: 1,
                    padding: '0 4px',
                  }}
                >
                  ×
                </button>
              </div>
              <div style={{ padding: '20px 24px' }}>
                <p style={{ color: '#6e6b7b', fontSize: 15, margin: 0 }}>
                  Selecione o fuso horário da consulta antes de um novo agendamento.
                </p>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
