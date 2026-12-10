import type { Appointment } from '@/models/appointment.model';

export type RescheduleOrigin = 'referral' | 'avulsa';

export interface RescheduleRuleDefinition {
  rule: string;
}

export type RescheduleContentByOrigin = Record<RescheduleOrigin, RescheduleRuleDefinition>;

export interface RescheduleParagraphValues {
  specialtyName: string;
  doctorName: string;
  rule: string;
}

export interface RescheduleDialogProps {
  appointment: Appointment | null;
  onBack: () => void;
  onConfirm: () => void;
}
