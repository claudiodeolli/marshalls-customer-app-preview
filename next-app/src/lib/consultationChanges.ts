import { CONSULTATION_CHANGES_STORAGE_KEY, MAXIMUM_CHANGES_PER_CONSULTATION } from '@/constants/reschedule.constants';
import type { Appointment } from '@/models/appointment.model';
import { consultaJaTeveAlteracaoDeHorario } from './reagendamentos';

// A referral appointment cancelled in time gives the referral back, and the
// next booking with it is the same consultation; a paid one keeps its own uuid
// as credit. That is why the key is the referral when there is one.
function getConsultationKey(appointment: Appointment): string {
  const referralUuid = appointment.beneficiaryMedicalReferral?.uuid;

  if (referralUuid !== undefined && referralUuid.length > 0) return `referral:${referralUuid}`;

  return `appointment:${appointment.uuid}`;
}

function readChangedConsultationKeys(): string[] {
  if (typeof window === 'undefined') return [];

  try {
    const storedKeys: unknown = JSON.parse(localStorage.getItem(CONSULTATION_CHANGES_STORAGE_KEY) ?? '[]');

    return Array.isArray(storedKeys) ? storedKeys.filter((key): key is string => typeof key === 'string') : [];
  } catch {
    return [];
  }
}

function countRegisteredChanges(appointment: Appointment): number {
  const consultationKey = getConsultationKey(appointment);
  const cancellationCount = readChangedConsultationKeys().filter((key) => key === consultationKey).length;
  const rescheduleCount = consultaJaTeveAlteracaoDeHorario(appointment.uuid) ? 1 : 0;

  return cancellationCount + rescheduleCount;
}

export function registerConsultationCancellation(appointment: Appointment): void {
  if (typeof window === 'undefined') return;

  const changedKeys = readChangedConsultationKeys();
  localStorage.setItem(
    CONSULTATION_CHANGES_STORAGE_KEY,
    JSON.stringify([...changedKeys, getConsultationKey(appointment)]),
  );
}

export function hasReachedChangeLimit(appointment: Appointment): boolean {
  return countRegisteredChanges(appointment) >= MAXIMUM_CHANGES_PER_CONSULTATION;
}
