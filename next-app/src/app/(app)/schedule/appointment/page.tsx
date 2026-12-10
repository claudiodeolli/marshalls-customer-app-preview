'use client';

import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import type { Appointment } from '@/models/appointment.model';
import usePrimeiraCarga from '@/hooks/usePrimeiraCarga';
import { useAuth } from '@/lib/AuthContext';
import { getMinutesUntilStart, hasValidAppointmentStartDateTime } from '@/lib/appointmentTime';
import SkeletonAppointment from '@/components/features/schedule/SkeletonAppointment';
import AttendanceFlowModal from '@/components/features/atendimento/AttendanceFlowModal';
import TeleconsultaEntryPhase from '@/components/features/schedule/teleconsulta/TeleconsultaEntryPhase';
import TeleconsultaPreparationPhase from '@/components/features/schedule/teleconsulta/TeleconsultaPreparationPhase';
import TeleconsultaRoom from '@/components/features/schedule/teleconsulta/TeleconsultaRoom';
import { getTeleconsultaPhase } from '@/components/features/schedule/teleconsulta/teleconsultaPhases';
import {
  TELECONSULTA_MEDIA_TEXTS,
  TELECONSULTA_PAGE_TEXTS,
  TELECONSULTA_PHASES,
  TELECONSULTA_ROUTE,
} from '@/components/features/schedule/teleconsulta/teleconsultaConstants';

export default function ScheduleAppointmentPage(): ReactElement {
  const router = useRouter();
  const { user } = useAuth();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [isAppointmentLoaded, setIsAppointmentLoaded] = useState(false);
  const [minutesUntilStart, setMinutesUntilStart] = useState(0);
  const [isRequestingMedia, setIsRequestingMedia] = useState(false);
  const [isRoomOpen, setIsRoomOpen] = useState(false);
  const [isAttendanceFlowOpen, setIsAttendanceFlowOpen] = useState(false);
  const [hasMediaError, setHasMediaError] = useState(false);
  const isFirstLoad = usePrimeiraCarga();
  const patientName = `${user?.name ?? 'João da Silva'} – Titular`;

  useEffect(() => {
    try {
      const storedAppointment = localStorage.getItem('APPOINTMENT');

      if (storedAppointment !== null) {
        const parsedAppointment = JSON.parse(storedAppointment) as Appointment;
        setAppointment(parsedAppointment);
        setMinutesUntilStart(getMinutesUntilStart(parsedAppointment));
      }
    } catch {
      setAppointment(null);
    }

    setIsAppointmentLoaded(true);
  }, []);

  useEffect(() => {
    if (appointment === null) return undefined;

    const interval = setInterval(() => {
      setMinutesUntilStart(getMinutesUntilStart(appointment));
    }, 30000);

    return () => clearInterval(interval);
  }, [appointment]);

  const hasScheduledTime = hasValidAppointmentStartDateTime(appointment);
  const phase = hasScheduledTime ? getTeleconsultaPhase(minutesUntilStart) : null;
  const isBlocked = isAppointmentLoaded && phase === null;

  useEffect(() => {
    if (!isBlocked) return;

    router.replace(TELECONSULTA_ROUTE);
  }, [isBlocked, router]);

  async function startAppointment(): Promise<void> {
    if (isRequestingMedia) return;

    setIsRoomOpen(false);
    setHasMediaError(false);
    setIsRequestingMedia(true);

    try {
      await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    } catch {
      setHasMediaError(true);
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsRoomOpen(true);
    setIsRequestingMedia(false);
  }

  function openAttendanceFlow(): void {
    setIsAttendanceFlowOpen(true);
  }

  function finishAttendanceFlow(): void {
    setIsAttendanceFlowOpen(false);
    startAppointment();
  }

  function closeAttendanceFlow(): void {
    setIsAttendanceFlowOpen(false);
  }

  const isPageLoading = isFirstLoad || !isAppointmentLoaded;

  function renderPhaseBody(): ReactElement {
    if (isRequestingMedia) {
      return (
        <div className="_teleconsulta-media-loading">
          <p>{TELECONSULTA_MEDIA_TEXTS.requestingAccess}</p>
          <div className="spinner-border text-primary" style={{ width: '49px', height: '49px' }} />
        </div>
      );
    }

    if (phase === TELECONSULTA_PHASES.PREPARATION) {
      return <TeleconsultaPreparationPhase appointment={appointment} minutesUntilStart={minutesUntilStart} />;
    }

    return <TeleconsultaEntryPhase appointment={appointment} onStart={openAttendanceFlow} />;
  }

  return (
    <div className="_teleconsulta-page">
      <div className="_teleconsulta-page-heading">
        <h4 className="_teleconsulta-page-title">{TELECONSULTA_PAGE_TEXTS.title}</h4>
      </div>
      <p className="_teleconsulta-page-subtitle">{TELECONSULTA_PAGE_TEXTS.subtitle}</p>

      {hasMediaError && (
        <div className="_teleconsulta-media-error" role="alert">
          {TELECONSULTA_MEDIA_TEXTS.accessBlocked}
        </div>
      )}

      {isPageLoading && <SkeletonAppointment />}

      {!isPageLoading && phase !== null && !isRoomOpen && (
        <div className="_teleconsulta-card">
          <div className="_teleconsulta-card-body">{renderPhaseBody()}</div>
        </div>
      )}

      {!isPageLoading && phase !== null && isRoomOpen && <TeleconsultaRoom appointment={appointment} />}

      {isAttendanceFlowOpen && (
        <AttendanceFlowModal paciente={patientName} onClose={closeAttendanceFlow} onFinish={finishAttendanceFlow} />
      )}
    </div>
  );
}
