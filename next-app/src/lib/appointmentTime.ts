import { APPOINTMENT_TIME_ZONE_OFFSET, MILLISECONDS_PER_MINUTE } from '@/constants/appointment-time.constants';
import type { Appointment } from '@/models/appointment.model';

function parseAppointmentStart(dateText: string | null | undefined, timeText: string | null | undefined): Date {
  const [day, month, year] = (dateText ?? '').split('/');
  const [hour, minute] = (timeText ?? '').split(':');

  return new Date(`${year}-${month}-${day}T${hour}:${minute}:00${APPOINTMENT_TIME_ZONE_OFFSET}`);
}

export function getMinutesUntilStart(appointment: Appointment | null | undefined): number {
  const frozenMinutesUntilStart = appointment?.detail?.demoMinutes;

  if (frozenMinutesUntilStart !== undefined) return frozenMinutesUntilStart;

  const appointmentStart = parseAppointmentStart(appointment?.detail?.date, appointment?.detail?.from);

  if (Number.isNaN(appointmentStart.getTime())) return -1;

  return Math.ceil((appointmentStart.getTime() - Date.now()) / MILLISECONDS_PER_MINUTE);
}

export function hasValidAppointmentStartDateTime(appointment: Appointment | null | undefined): boolean {
  const appointmentStart = parseAppointmentStart(appointment?.detail?.date, appointment?.detail?.from);

  return !Number.isNaN(appointmentStart.getTime());
}
