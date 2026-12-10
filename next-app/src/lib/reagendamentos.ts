import { RESCHEDULE_STORAGE_KEY } from '@/constants/reschedule.constants';
import type { Appointment } from '@/models/appointment.model';
import type { AppointmentRescheduleRecord } from '@/models/appointment-reschedule.model';

function readRescheduleRecords(): AppointmentRescheduleRecord[] {
  if (typeof window === 'undefined') return [];

  try {
    const rawRecords = localStorage.getItem(RESCHEDULE_STORAGE_KEY);

    if (rawRecords === null) return [];

    const parsedRecords: unknown = JSON.parse(rawRecords);

    return Array.isArray(parsedRecords) ? (parsedRecords as AppointmentRescheduleRecord[]) : [];
  } catch {
    return [];
  }
}

export function registrarReagendamento(uuidOriginal: string | null | undefined, novoAgendamento: Appointment): void {
  if (typeof window === 'undefined') return;
  if (uuidOriginal === null || uuidOriginal === undefined || uuidOriginal.length === 0) return;

  try {
    const records = readRescheduleRecords();
    localStorage.setItem(RESCHEDULE_STORAGE_KEY, JSON.stringify([...records, { uuidOriginal, novoAgendamento }]));
  } catch {
    return;
  }
}

export function aplicarReagendamentos(agendamentos: Appointment[]): Appointment[] {
  const rescheduleRecords = readRescheduleRecords();

  if (rescheduleRecords.length === 0) return agendamentos;

  const replacementByOriginalUuid = new Map<string, Appointment>(
    rescheduleRecords.map((record) => [record.uuidOriginal, record.novoAgendamento]),
  );

  return agendamentos.flatMap((agendamento) => {
    const replacement = replacementByOriginalUuid.get(agendamento.uuid);

    if (replacement === undefined) return [agendamento];

    return [replacement];
  });
}

export function consultaJaTeveAlteracaoDeHorario(uuid: string | null | undefined): boolean {
  if (uuid === null || uuid === undefined || uuid.length === 0) return false;

  return readRescheduleRecords().some((record) => record.uuidOriginal === uuid || record.novoAgendamento.uuid === uuid);
}
