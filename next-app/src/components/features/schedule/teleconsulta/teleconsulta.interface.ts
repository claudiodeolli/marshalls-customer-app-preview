import type { Appointment } from '@/models/appointment.model';

export type TeleconsultaPhase = 'preparation' | 'entry';

export type TeleconsultaIconName = 'camera' | 'calendar' | 'clipboard' | 'pen' | 'identityDocument' | 'doctor';

export interface TeleconsultaPhases {
  PREPARATION: TeleconsultaPhase;
  ENTRY: TeleconsultaPhase;
}

export interface TeleconsultaIconProps {
  name: string;
  size: number;
  testId?: string;
}

export interface TeleconsultaAppointmentBannerProps {
  appointment: Appointment;
}

export interface TeleconsultaEntryPhaseProps {
  appointment: Appointment | null;
  onStart: () => void;
}

export interface TeleconsultaPhaseNoteProps {
  isEntryPhase: boolean;
}

export interface TeleconsultaPreparationPhaseProps {
  appointment: Appointment | null;
  minutesUntilStart: number;
}

export interface TeleconsultaRoomProps {
  appointment: Appointment | null;
}
