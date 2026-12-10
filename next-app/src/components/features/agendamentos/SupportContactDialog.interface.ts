export type SupportContactAction = 'reagendar' | 'cancelar';

export interface SupportContactDialogProps {
  open: boolean;
  action: SupportContactAction | null;
  onClose: () => void;
  onContactSupport: () => void;
}
