import type { CSSProperties, ReactNode } from 'react';
import type { Appointment } from '@/models/appointment.model';

export type AppointmentCountdownStage = 'days' | 'tomorrow' | 'hours' | 'minutes' | 'unlocked';

export interface AgendFilterSelectProps {
  value: string;
  onChange: (value: string) => void;
  minWidth?: string;
}

export interface BlockedEnterWrapperProps {
  appointment: Appointment;
  canEnter: boolean;
  onBlockedClick: () => void;
  style?: CSSProperties;
  children: ReactNode;
}

export interface CountdownIconProps {
  minutes: number;
}

export interface PendingAvulsaAppointment {
  uuid: string;
  name: string;
  price?: number;
}

export interface ConvertedDateTime {
  date: string;
  time: string;
}
