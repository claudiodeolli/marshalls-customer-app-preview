import type { Appointment } from '@/models/appointment.model';

export interface CancelDialogProps {
  open: boolean;
  appointment: Appointment | null;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export interface CancelWarning {
  paragraphs: string[];
  asksForConfirmation: boolean;
}
