import type { Appointment } from '@/models/appointment.model';

export interface AppointmentRescheduleRecord {
  uuidOriginal: string;
  novoAgendamento: Appointment;
}
